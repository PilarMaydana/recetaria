-- =====================================================================
-- RecetarIA: esquema inicial de la base de datos (Supabase / Postgres)
-- Copiá y pegá este archivo entero en el "SQL Editor" de Supabase y
-- tocá "Run". Crea tablas, reglas de seguridad (RLS) y funciones.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------

-- Perfil público de cada persona (1 a 1 con auth.users)
create table public.perfiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nombre     text not null check (char_length(nombre) between 1 and 40),
  color      text not null default '#14513a',
  creado_en  timestamptz not null default now()
);

-- Un hogar (casa) con su alacena, lista y miembros
create table public.hogares (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null check (char_length(nombre) between 1 and 40),
  codigo      text not null unique,
  creado_por  uuid references public.perfiles (id) on delete set null,
  creado_en   timestamptz not null default now()
);

-- Quién pertenece a qué hogar (una persona puede estar en varios)
create table public.miembros_hogar (
  hogar_id    uuid not null references public.hogares (id) on delete cascade,
  usuario_id  uuid not null references public.perfiles (id) on delete cascade,
  unido_en    timestamptz not null default now(),
  primary key (hogar_id, usuario_id)
);
create index on public.miembros_hogar (usuario_id);

-- Secciones del inventario (máximo 5 por hogar, renombrables)
create table public.secciones (
  id         uuid primary key default gen_random_uuid(),
  hogar_id   uuid not null references public.hogares (id) on delete cascade,
  nombre     text not null check (char_length(nombre) between 1 and 24),
  orden      int not null default 0,
  creado_en  timestamptz not null default now()
);
create index on public.secciones (hogar_id);

-- Productos de la alacena
create table public.items (
  id              uuid primary key default gen_random_uuid(),
  hogar_id        uuid not null references public.hogares (id) on delete cascade,
  seccion_id      uuid not null references public.secciones (id) on delete restrict,
  nombre          text not null check (char_length(nombre) between 1 and 60),
  cantidad        numeric not null default 0 check (cantidad >= 0),
  cantidad_max    numeric not null default 1 check (cantidad_max >= 0),
  unidad          text not null default 'u',
  vence           date,
  actualizado_en  timestamptz not null default now()
);
create index on public.items (hogar_id);

-- Lista del súper
create table public.lista_compras (
  id                  uuid primary key default gen_random_uuid(),
  hogar_id            uuid not null references public.hogares (id) on delete cascade,
  nombre              text not null check (char_length(nombre) between 1 and 60),
  cantidad            numeric not null default 1 check (cantidad > 0),
  unidad              text not null default 'u',
  seccion_destino_id  uuid references public.secciones (id) on delete set null,
  sugerido            boolean not null default false,
  agregado_por        uuid default auth.uid() references public.perfiles (id) on delete set null,
  comprado            boolean not null default false,
  -- Guarda qué se sumó a la alacena al tildar, para poder deshacerlo
  reabastecido        jsonb,
  creado_en           timestamptz not null default now()
);
create index on public.lista_compras (hogar_id);

-- Preferencias de alimentación y salud de cada persona
create table public.preferencias (
  usuario_id    uuid primary key references public.perfiles (id) on delete cascade,
  dietas        text[] not null default '{}',
  alergias      text[] not null default '{}',
  objetivos     text[] not null default '{}',
  evitar        text[] not null default '{}',
  kcal_diarias  int not null default 2000 check (kcal_diarias between 800 and 6000)
);

-- Calorías consumidas por día (para la meta diaria)
create table public.consumo (
  usuario_id  uuid not null references public.perfiles (id) on delete cascade,
  fecha       date not null default current_date,
  kcal        int not null default 0,
  primary key (usuario_id, fecha)
);

-- Historial de actividad de cada hogar
create table public.actividad (
  id          bigint generated always as identity primary key,
  hogar_id    uuid not null references public.hogares (id) on delete cascade,
  usuario_id  uuid references public.perfiles (id) on delete set null,
  texto       text not null,
  creado_en   timestamptz not null default now()
);
create index on public.actividad (hogar_id, creado_en desc);

-- ---------------------------------------------------------------------
-- Funciones de ayuda para las reglas de seguridad
-- ---------------------------------------------------------------------

create or replace function public.es_miembro(p_hogar uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from miembros_hogar where hogar_id = p_hogar and usuario_id = auth.uid()
  );
$$;

-- ¿La persona logueada comparte algún hogar con p_usuario?
create or replace function public.comparte_hogar(p_usuario uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_usuario = auth.uid() or exists (
    select 1
    from miembros_hogar a
    join miembros_hogar b on a.hogar_id = b.hogar_id
    where a.usuario_id = auth.uid() and b.usuario_id = p_usuario
  );
$$;

-- ---------------------------------------------------------------------
-- Reglas de seguridad (Row Level Security)
-- Todos los miembros de un hogar pueden ver y editar todo lo del hogar.
-- ---------------------------------------------------------------------

alter table public.perfiles       enable row level security;
alter table public.hogares        enable row level security;
alter table public.miembros_hogar enable row level security;
alter table public.secciones      enable row level security;
alter table public.items          enable row level security;
alter table public.lista_compras  enable row level security;
alter table public.preferencias   enable row level security;
alter table public.consumo        enable row level security;
alter table public.actividad      enable row level security;

create policy "ver perfiles de mi gente" on public.perfiles
  for select using (public.comparte_hogar(id));
create policy "editar mi perfil" on public.perfiles
  for update using (id = auth.uid());

create policy "ver mis hogares" on public.hogares
  for select using (public.es_miembro(id));
create policy "editar mis hogares" on public.hogares
  for update using (public.es_miembro(id));
-- Los hogares se crean con la función crear_hogar()

create policy "ver miembros de mis hogares" on public.miembros_hogar
  for select using (public.es_miembro(hogar_id));
create policy "salir de un hogar" on public.miembros_hogar
  for delete using (usuario_id = auth.uid());
-- Para entrar a un hogar se usa la función unirse_hogar()

create policy "secciones del hogar" on public.secciones
  for all using (public.es_miembro(hogar_id)) with check (public.es_miembro(hogar_id));
create policy "items del hogar" on public.items
  for all using (public.es_miembro(hogar_id)) with check (public.es_miembro(hogar_id));
create policy "lista del hogar" on public.lista_compras
  for all using (public.es_miembro(hogar_id)) with check (public.es_miembro(hogar_id));

create policy "ver actividad del hogar" on public.actividad
  for select using (public.es_miembro(hogar_id));
create policy "registrar actividad" on public.actividad
  for insert with check (public.es_miembro(hogar_id) and usuario_id = auth.uid());

-- Cualquiera del hogar puede ver y editar las preferencias de los demás
create policy "ver preferencias" on public.preferencias
  for select using (public.comparte_hogar(usuario_id));
create policy "editar preferencias" on public.preferencias
  for update using (public.comparte_hogar(usuario_id));

create policy "mi consumo" on public.consumo
  for all using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());

-- ---------------------------------------------------------------------
-- Reglas de negocio
-- ---------------------------------------------------------------------

-- Máximo 5 secciones por hogar
create or replace function public.limitar_secciones()
returns trigger language plpgsql as $$
begin
  if (select count(*) from public.secciones where hogar_id = new.hogar_id) >= 5 then
    raise exception 'Un hogar puede tener hasta 5 secciones';
  end if;
  return new;
end;
$$;
create trigger limitar_secciones before insert on public.secciones
  for each row execute function public.limitar_secciones();

-- Al registrarse, se crea el perfil y las preferencias vacías
create or replace function public.al_crear_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  colores text[] := array['#14513a','#a8541a','#2e6f8e','#7a4fa0','#b5482e','#3d7a4a','#9a3a6a'];
begin
  insert into perfiles (id, nombre, color)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''), split_part(new.email, '@', 1)),
    colores[1 + floor(random() * array_length(colores, 1))::int]
  );
  insert into preferencias (usuario_id) values (new.id);
  return new;
end;
$$;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.al_crear_usuario();

-- Crea un hogar con las 5 secciones iniciales y te suma como miembro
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

  insert into hogares (nombre, codigo, creado_por)
  values (trim(p_nombre), v_codigo, auth.uid())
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

-- Entrar a un hogar con su código de invitación
create or replace function public.unirse_hogar(p_codigo text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_hogar uuid;
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  select id into v_hogar from hogares where upper(codigo) = upper(trim(p_codigo));
  if v_hogar is null then raise exception 'No encontramos un hogar con ese código'; end if;
  insert into miembros_hogar (hogar_id, usuario_id) values (v_hogar, auth.uid())
  on conflict do nothing;
  insert into actividad (hogar_id, usuario_id, texto)
  values (v_hogar, auth.uid(), 'se unió al hogar');
  return v_hogar;
end;
$$;

-- Convierte cantidades entre unidades compatibles (g/kg y ml/L)
create or replace function public.convertir(p_cant numeric, p_de text, p_a text)
returns numeric language sql immutable as $$
  select case
    when p_de = p_a then p_cant
    when p_de = 'kg' and p_a = 'g' then p_cant * 1000
    when p_de = 'g' and p_a = 'kg' then p_cant / 1000
    when p_de = 'L' and p_a = 'ml' then p_cant * 1000
    when p_de = 'ml' and p_a = 'L' then p_cant / 1000
    else p_cant
  end;
$$;

-- Tildar / destildar un producto de la lista del súper.
-- Al tildar, se suma automáticamente a la alacena. Al destildar, se deshace.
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
      update items set
        cantidad = it.cantidad + v_sumado,
        cantidad_max = greatest(it.cantidad_max, it.cantidad + v_sumado),
        actualizado_en = now()
      where id = it.id;
      update lista_compras set comprado = true,
        reabastecido = jsonb_build_object('item_id', it.id, 'nuevo', false,
          'antes', jsonb_build_object('cantidad', it.cantidad, 'cantidad_max', it.cantidad_max))
      where id = l.id;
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
    if l.reabastecido is not null then
      if (l.reabastecido ->> 'nuevo')::boolean then
        delete from items where id = (l.reabastecido ->> 'item_id')::uuid;
      else
        update items set
          cantidad = (l.reabastecido -> 'antes' ->> 'cantidad')::numeric,
          cantidad_max = (l.reabastecido -> 'antes' ->> 'cantidad_max')::numeric,
          actualizado_en = now()
        where id = (l.reabastecido ->> 'item_id')::uuid;
      end if;
    end if;
    update lista_compras set comprado = false, reabastecido = null where id = l.id;
  end if;
end;
$$;

-- Sumar calorías a la meta diaria de la persona logueada
create or replace function public.sumar_consumo(p_kcal int)
returns void language sql security definer set search_path = public as $$
  insert into consumo (usuario_id, fecha, kcal) values (auth.uid(), current_date, p_kcal)
  on conflict (usuario_id, fecha) do update set kcal = consumo.kcal + excluded.kcal;
$$;

grant execute on function public.crear_hogar(text) to authenticated;
grant execute on function public.unirse_hogar(text) to authenticated;
grant execute on function public.tildar_compra(uuid, boolean) to authenticated;
grant execute on function public.sumar_consumo(int) to authenticated;

-- ---------------------------------------------------------------------
-- Cambios en vivo: cuando alguien del hogar edita, los demás lo ven
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.items, public.lista_compras, public.secciones;
