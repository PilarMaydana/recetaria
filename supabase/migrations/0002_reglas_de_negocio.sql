-- =====================================================================
-- RecetarIA: reglas de negocio decididas (diciembre 2026)
-- Correr DESPUÉS de 0001_esquema_inicial.sql, en el SQL Editor de Supabase.
--
-- 1. Umbral de "poco stock" configurable por hogar (30% por defecto)
-- 2. Lo que pasa a Bajo o Agotado se suma solo a la lista
--    (si alguien lo quita, no vuelve hasta que se reponga y vuelva a bajar)
-- 3. Vencidos: "Lo tiré" deja la cantidad en 0 (eso lo hace la app)
-- 4. Administrador del hogar
-- 5. Preferencias: cada persona edita solo las suyas
-- 6. Límite diario de recetas con IA por hogar
-- =====================================================================

-- ---------------------------------------------------------------------
-- Columnas nuevas
-- ---------------------------------------------------------------------

alter table public.hogares
  add column umbral_bajo int not null default 30 check (umbral_bajo between 5 and 90),
  add column admin_id uuid references public.perfiles (id) on delete set null;

-- Hogares que ya existían: el administrador es quien lo creó
-- (o el miembro más antiguo si quien lo creó ya no está)
update public.hogares h set admin_id = coalesce(
  (select h.creado_por where exists (
     select 1 from public.miembros_hogar m where m.hogar_id = h.id and m.usuario_id = h.creado_por)),
  (select m.usuario_id from public.miembros_hogar m where m.hogar_id = h.id order by m.unido_en limit 1));

-- true = alguien quitó la sugerencia de la lista; no se vuelve a sugerir
-- hasta que el producto se reponga
alter table public.items
  add column sugerencia_descartada boolean not null default false;

-- ---------------------------------------------------------------------
-- 4. Administrador del hogar
-- ---------------------------------------------------------------------

create or replace function public.es_admin(p_hogar uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from hogares where id = p_hogar and admin_id = auth.uid());
$$;

-- Los miembros solo pueden cambiar el nombre del hogar directamente.
-- Código, umbral y administrador se cambian con las funciones de abajo.
revoke update on public.hogares from authenticated;
grant update (nombre) on public.hogares to authenticated;

-- Para salir de un hogar se usa salir_hogar() (pasa el rol si hace falta)
drop policy if exists "salir de un hogar" on public.miembros_hogar;

-- crear_hogar: ahora también deja a quien lo crea como administrador
create or replace function public.crear_hogar(p_nombre text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_hogar uuid;
  v_codigo text;
  v_prefijo text;
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  v_prefijo := coalesce(nullif(upper(left(regexp_replace(
    translate(lower(p_nombre), 'áéíóúñü', 'aeiounu'), '[^a-z]', '', 'g'), 5)), ''), 'HOGAR');
  loop
    v_codigo := v_prefijo || '-' || (1000 + floor(random() * 9000))::int;
    exit when not exists (select 1 from hogares where codigo = v_codigo);
  end loop;

  insert into hogares (nombre, codigo, creado_por, admin_id)
  values (trim(p_nombre), v_codigo, auth.uid(), auth.uid())
  returning id into v_hogar;

  insert into miembros_hogar (hogar_id, usuario_id) values (v_hogar, auth.uid());

  insert into secciones (hogar_id, nombre, orden)
  select v_hogar, n, o
  from unnest(array['Heladera','Alacena','Especias','Freezer','Verdulería']) with ordinality as t(n, o);

  insert into actividad (hogar_id, usuario_id, texto)
  values (v_hogar, auth.uid(), 'creó el hogar ' || trim(p_nombre));
  return v_hogar;
end;
$$;

-- Salir de un hogar. Si sale el administrador, el rol pasa al miembro más
-- antiguo. Si sale el último miembro, el hogar se borra con todos sus datos.
create or replace function public.salir_hogar(p_hogar uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_siguiente uuid;
begin
  if not es_miembro(p_hogar) then raise exception 'No sos parte de ese hogar'; end if;
  delete from miembros_hogar where hogar_id = p_hogar and usuario_id = auth.uid();
  select usuario_id into v_siguiente from miembros_hogar where hogar_id = p_hogar order by unido_en limit 1;
  if v_siguiente is null then
    delete from hogares where id = p_hogar;
    return;
  end if;
  update hogares set admin_id = v_siguiente where id = p_hogar and admin_id = auth.uid();
  insert into actividad (hogar_id, usuario_id, texto) values (p_hogar, null, (select nombre from perfiles where id = auth.uid()) || ' salió del hogar');
end;
$$;

create or replace function public.echar_miembro(p_hogar uuid, p_usuario uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not es_admin(p_hogar) then raise exception 'Solo el administrador puede hacer esto'; end if;
  if p_usuario = auth.uid() then raise exception 'No te podés sacar a vos mismo'; end if;
  delete from miembros_hogar where hogar_id = p_hogar and usuario_id = p_usuario;
  insert into actividad (hogar_id, usuario_id, texto)
  values (p_hogar, auth.uid(), 'sacó a ' || (select nombre from perfiles where id = p_usuario) || ' del hogar');
end;
$$;

create or replace function public.transferir_admin(p_hogar uuid, p_usuario uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not es_admin(p_hogar) then raise exception 'Solo el administrador puede hacer esto'; end if;
  if not exists (select 1 from miembros_hogar where hogar_id = p_hogar and usuario_id = p_usuario) then
    raise exception 'Esa persona no es parte del hogar';
  end if;
  update hogares set admin_id = p_usuario where id = p_hogar;
  insert into actividad (hogar_id, usuario_id, texto)
  values (p_hogar, auth.uid(), 'le pasó la administración a ' || (select nombre from perfiles where id = p_usuario));
end;
$$;

-- Genera un código de invitación nuevo (el anterior deja de servir)
create or replace function public.regenerar_codigo(p_hogar uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_codigo text;
  v_prefijo text;
begin
  if not es_admin(p_hogar) then raise exception 'Solo el administrador puede hacer esto'; end if;
  select split_part(codigo, '-', 1) into v_prefijo from hogares where id = p_hogar;
  loop
    v_codigo := v_prefijo || '-' || (1000 + floor(random() * 9000))::int;
    exit when not exists (select 1 from hogares where codigo = v_codigo);
  end loop;
  update hogares set codigo = v_codigo where id = p_hogar;
  insert into actividad (hogar_id, usuario_id, texto) values (p_hogar, auth.uid(), 'cambió el código de invitación');
  return v_codigo;
end;
$$;

create or replace function public.borrar_hogar(p_hogar uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not es_admin(p_hogar) then raise exception 'Solo el administrador puede hacer esto'; end if;
  delete from hogares where id = p_hogar;
end;
$$;

-- ---------------------------------------------------------------------
-- 1. Umbral de "poco stock" (lo cambia el administrador)
-- ---------------------------------------------------------------------

create or replace function public.cambiar_umbral(p_hogar uuid, p_umbral int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not es_admin(p_hogar) then raise exception 'Solo el administrador puede hacer esto'; end if;
  update hogares set umbral_bajo = p_umbral where id = p_hogar;
  insert into actividad (hogar_id, usuario_id, texto)
  values (p_hogar, auth.uid(), 'cambió el aviso de poco stock a ' || p_umbral || '%');
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Sumar solo a la lista lo que pasa a Bajo o Agotado
-- ---------------------------------------------------------------------

create or replace function public.esta_bajo(p_cant numeric, p_max numeric, p_umbral int)
returns boolean language sql immutable as $$
  select p_max > 0 and p_cant * 100 < p_max * p_umbral;
$$;

create or replace function public.al_cambiar_stock()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_umbral int;
  v_bajo boolean;
  v_antes boolean;
begin
  select umbral_bajo into v_umbral from hogares where id = new.hogar_id;
  v_bajo := esta_bajo(new.cantidad, new.cantidad_max, v_umbral);
  v_antes := tg_op = 'UPDATE' and esta_bajo(old.cantidad, old.cantidad_max, v_umbral);

  -- Se repuso: vuelve a poder sugerirse la próxima vez que baje
  if not v_bajo then
    new.sugerencia_descartada := false;
    return new;
  end if;

  -- Acaba de pasar a Bajo o Agotado
  if not v_antes and not new.sugerencia_descartada and not exists (
    select 1 from lista_compras
    where hogar_id = new.hogar_id and not comprado and lower(nombre) = lower(new.nombre)
  ) then
    insert into lista_compras (hogar_id, nombre, cantidad, unidad, seccion_destino_id, sugerido, agregado_por)
    values (new.hogar_id, new.nombre, greatest(new.cantidad_max - new.cantidad, 1), new.unidad,
            new.seccion_id, true, auth.uid());
  end if;
  return new;
end;
$$;

create trigger al_cambiar_stock before insert or update of cantidad, cantidad_max on public.items
  for each row execute function public.al_cambiar_stock();

-- Si alguien quita de la lista una sugerencia sin comprarla, no se vuelve a sugerir
create or replace function public.al_quitar_sugerencia()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.sugerido and not old.comprado then
    update items set sugerencia_descartada = true
    where hogar_id = old.hogar_id and lower(nombre) = lower(old.nombre);
  end if;
  return old;
end;
$$;

create trigger al_quitar_sugerencia after delete on public.lista_compras
  for each row execute function public.al_quitar_sugerencia();

-- tildar_compra: al destildar, primero se reabre el ítem de la lista y
-- después se descuenta de la alacena (así no se duplica la sugerencia)
create or replace function public.tildar_compra(p_id uuid, p_comprado boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  l lista_compras%rowtype;
  it items%rowtype;
  v_seccion uuid;
  v_sumado numeric;
begin
  select * into l from lista_compras where id = p_id for update;
  if not found or not es_miembro(l.hogar_id) then raise exception 'Producto no encontrado'; end if;
  if l.comprado = p_comprado then return; end if;

  if p_comprado then
    select * into it from items
      where hogar_id = l.hogar_id and lower(nombre) = lower(l.nombre)
      limit 1 for update;
    if found then
      v_sumado := convertir(l.cantidad, l.unidad, it.unidad);
      update lista_compras set comprado = true,
        reabastecido = jsonb_build_object('item_id', it.id, 'nuevo', false,
          'antes', jsonb_build_object('cantidad', it.cantidad, 'cantidad_max', it.cantidad_max, 'vence', it.vence))
      where id = l.id;
      update items set
        cantidad = it.cantidad + v_sumado,
        cantidad_max = greatest(it.cantidad_max, it.cantidad + v_sumado),
        -- si estaba vencido, lo nuevo ya no lo está
        vence = case when it.vence < current_date then null else it.vence end,
        actualizado_en = now()
      where id = it.id;
      v_seccion := it.seccion_id;
    else
      v_seccion := coalesce(
        (select id from secciones where id = l.seccion_destino_id and hogar_id = l.hogar_id),
        (select id from secciones where hogar_id = l.hogar_id order by orden, creado_en limit 1));
      insert into items (hogar_id, seccion_id, nombre, cantidad, cantidad_max, unidad)
      values (l.hogar_id, v_seccion, l.nombre, l.cantidad, l.cantidad, l.unidad)
      returning * into it;
      update lista_compras set comprado = true,
        reabastecido = jsonb_build_object('item_id', it.id, 'nuevo', true)
      where id = l.id;
    end if;
    insert into actividad (hogar_id, usuario_id, texto)
    values (l.hogar_id, auth.uid(), 'compró ' || l.nombre || ' y se sumó a ' ||
      coalesce((select nombre from secciones where id = v_seccion), 'la alacena'));
  else
    update lista_compras set comprado = false, reabastecido = null where id = l.id;
    if l.reabastecido is not null then
      if (l.reabastecido ->> 'nuevo')::boolean then
        delete from items where id = (l.reabastecido ->> 'item_id')::uuid;
      else
        update items set
          cantidad = (l.reabastecido -> 'antes' ->> 'cantidad')::numeric,
          cantidad_max = (l.reabastecido -> 'antes' ->> 'cantidad_max')::numeric,
          vence = coalesce((l.reabastecido -> 'antes' ->> 'vence')::date, vence),
          actualizado_en = now()
        where id = (l.reabastecido ->> 'item_id')::uuid;
      end if;
    end if;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Preferencias: cada persona edita solo las suyas
--    (las demás personas del hogar las pueden ver, para las recetas)
-- ---------------------------------------------------------------------

drop policy if exists "editar preferencias" on public.preferencias;
create policy "editar mis preferencias" on public.preferencias
  for update using (usuario_id = auth.uid());

-- ---------------------------------------------------------------------
-- 6. Límite diario de recetas con IA por hogar
-- ---------------------------------------------------------------------

create table public.uso_ia (
  hogar_id   uuid not null references public.hogares (id) on delete cascade,
  fecha      date not null default current_date,
  proveedor  text not null,
  pedidos    int not null default 0,
  primary key (hogar_id, fecha, proveedor)
);
alter table public.uso_ia enable row level security;
create policy "ver uso de IA del hogar" on public.uso_ia
  for select using (public.es_miembro(hogar_id));

-- Cuenta un pedido si todavía no se llegó al límite del día.
-- Devuelve true si se puede usar, false si ya se llegó al límite.
create or replace function public.usar_ia(p_hogar uuid, p_proveedor text, p_limite int)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_pedidos int;
begin
  if not es_miembro(p_hogar) then raise exception 'No sos parte de ese hogar'; end if;
  insert into uso_ia (hogar_id, fecha, proveedor, pedidos) values (p_hogar, current_date, p_proveedor, 0)
  on conflict do nothing;
  update uso_ia set pedidos = pedidos + 1
  where hogar_id = p_hogar and fecha = current_date and proveedor = p_proveedor and pedidos < p_limite
  returning pedidos into v_pedidos;
  return v_pedidos is not null;
end;
$$;

grant execute on function public.salir_hogar(uuid) to authenticated;
grant execute on function public.echar_miembro(uuid, uuid) to authenticated;
grant execute on function public.transferir_admin(uuid, uuid) to authenticated;
grant execute on function public.regenerar_codigo(uuid) to authenticated;
grant execute on function public.borrar_hogar(uuid) to authenticated;
grant execute on function public.cambiar_umbral(uuid, int) to authenticated;
grant execute on function public.usar_ia(uuid, text, int) to authenticated;
