-- ============================================
-- ESQUEMA DE BASE DE DATOS - TAMEHOUSE
-- Este archivo documenta las tablas y permisos
-- creados en Supabase. Si se necesita recrear
-- la base de datos desde cero, ejecutar estas
-- consultas en el SQL Editor de Supabase, en orden.
-- ============================================

-- ============================================
-- TABLAS
-- ============================================

-- Tabla de productos
create table productos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  precio integer not null,
  categoria text,
  activo boolean default true,
  created_at timestamp with time zone default now()
);

-- Datos de envío del producto (peso y dimensiones)
-- No se muestran en el sitio público, solo se usan
-- internamente para calcular costo de envío
alter table productos
  add column alto_cm numeric,
  add column ancho_cm numeric,
  add column largo_cm numeric,
  add column peso_kg numeric;

-- Tabla de variantes (talla/color) de cada producto
create table variantes (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid references productos(id) on delete cascade,
  talla text,
  color text,
  stock integer not null default 0,
  created_at timestamp with time zone default now()
);

-- Tabla de pedidos
create table pedidos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references auth.users(id),
  estado text not null default 'pagado', -- pagado, preparando, despachado, entregado
  total integer not null,
  direccion text,
  comuna text,
  numero_seguimiento text,
  created_at timestamp with time zone default now()
);

-- Datos de despacho del pedido, capturados en el checkout. Van
-- aparte de direccion/comuna (que son el texto legible que se
-- muestra en el panel) porque Chilexpress necesita el código de
-- cobertura de la comuna y la calle/número por separado, no un
-- solo texto libre. servicio_type_code es el código de servicio de
-- Chilexpress a usar (elegido por el cliente en envío a domicilio,
-- o el más barato disponible en retiro en sucursal).
alter table pedidos
  add column comuna_code text,
  add column calle text,
  add column numero text,
  add column depto text,
  add column destinatario_nombre text,
  add column destinatario_telefono text,
  add column destinatario_email text,
  add column servicio_type_code integer,
  add column retiro_oficina_code integer,
  add column retiro_oficina_nombre text;

-- Etiqueta de envío (imagen JPEG en base64) que devuelve Chilexpress
-- al generar el envío. Se guarda para poder reimprimirla desde el
-- panel sin tener que generar el envío de nuevo.
alter table pedidos
  add column etiqueta_chilexpress text;

-- Tabla de items dentro de cada pedido
create table pedido_items (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid references pedidos(id) on delete cascade,
  variante_id uuid references variantes(id),
  cantidad integer not null,
  precio_unitario integer not null
);

-- Tabla de perfiles (datos de usuario que no son de auth)
-- 1 a 1 con auth.users. rol distingue clientes de admins;
-- tambien sirve a futuro para historial de pedidos, datos
-- de contacto, etc. del lado cliente.
create table perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  rol text not null default 'cliente', -- 'cliente' | 'admin'
  nombre text,
  telefono text,
  created_at timestamp with time zone default now()
);

-- Tabla de imagenes de producto (una o mas por producto)
-- Los archivos en si viven en Supabase Storage, bucket "productos";
-- aqui solo se guarda la URL publica y el orden de despliegue.
create table producto_imagenes (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid references productos(id) on delete cascade,
  url text not null,
  orden integer not null default 0,
  created_at timestamp with time zone default now()
);

-- Tabla de shows
create table shows (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  ciudad text not null,
  lugar text,
  link_entradas text,
  created_at timestamp with time zone default now()
);

-- Configuración de música (enlaces de Spotify/YouTube que se
-- muestran en la página pública de música). Fila única, id siempre 1.
create table configuracion_musica (
  id integer primary key default 1,
  spotify_url text,
  youtube_url text,
  updated_at timestamp with time zone default now(),
  constraint configuracion_musica_fila_unica check (id = 1)
);

insert into configuracion_musica (id) values (1);

-- Registro de intentos de login (para rate limiting). Se escribe y
-- lee solo desde el server (service role) en /api/auth/login, nunca
-- desde el cliente -- por eso no tiene ninguna policy: RLS activado
-- sin excepciones bloquea a anon/authenticated por completo.
create table intentos_login (
  id bigint generated always as identity primary key,
  email text not null,
  ip text,
  exitoso boolean not null,
  creado_en timestamp with time zone default now()
);

create index intentos_login_email_creado_en_idx on intentos_login (email, creado_en);
create index intentos_login_ip_creado_en_idx on intentos_login (ip, creado_en);

-- Imagenes del hero de la home (una fila = una imagen, en orden).
-- Con una sola fila se ve como imagen unica; con varias, como
-- carrusel -- el frontend decide como mostrarlas, no la tabla.
-- Los archivos viven en Supabase Storage, bucket "hero".
create table hero_slides (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  logo_oscuro boolean not null default false,
  orden integer not null default 0,
  created_at timestamp with time zone default now()
);

-- Título y subtítulo que se muestran sobre la portada de la home.
-- Fila única, id siempre 1, sembrada con el texto actual. Pueden
-- quedar en null si se prefiere no mostrar título/subtítulo.
create table configuracion_hero (
  id integer primary key default 1,
  titulo text default 'Aerstame',
  subtitulo text default 'Merchandising oficial',
  updated_at timestamp with time zone default now(),
  constraint configuracion_hero_fila_unica check (id = 1)
);

insert into configuracion_hero (id) values (1);

-- ============================================
-- PERMISOS (ROW LEVEL SECURITY)
-- ============================================

alter table productos enable row level security;
alter table variantes enable row level security;
alter table producto_imagenes enable row level security;
alter table pedidos enable row level security;
alter table pedido_items enable row level security;
alter table shows enable row level security;
alter table configuracion_musica enable row level security;
alter table intentos_login enable row level security;
alter table hero_slides enable row level security;
alter table configuracion_hero enable row level security;

-- Productos: lectura pública
create policy "Productos visibles para todos"
on productos for select
using (true);

-- Variantes: lectura pública
create policy "Variantes visibles para todos"
on variantes for select
using (true);

-- Imagenes de producto: lectura pública
create policy "Imagenes de productos visibles para todos"
on producto_imagenes for select
using (true);

-- Shows: lectura pública
create policy "Shows visibles para todos"
on shows for select
using (true);

-- Configuracion musica: lectura pública
create policy "Configuracion musica visible para todos"
on configuracion_musica for select
using (true);

-- Hero slides: lectura pública
create policy "Hero slides visibles para todos"
on hero_slides for select
using (true);

-- Configuracion hero: lectura pública
create policy "Configuracion hero visible para todos"
on configuracion_hero for select
using (true);

-- Pedidos: cada cliente solo ve y crea los suyos
create policy "Clientes ven sus propios pedidos"
on pedidos for select
using (auth.uid() = cliente_id);

create policy "Clientes crean sus propios pedidos"
on pedidos for insert
with check (auth.uid() = cliente_id);

-- Pedido items: solo visibles si el pedido es del cliente
create policy "Items visibles si el pedido es propio"
on pedido_items for select
using (
  exists (
    select 1 from pedidos
    where pedidos.id = pedido_items.pedido_id
    and pedidos.cliente_id = auth.uid()
  )
);

create policy "Items creables si el pedido es propio"
on pedido_items for insert
with check (
  exists (
    select 1 from pedidos
    where pedidos.id = pedido_items.pedido_id
    and pedidos.cliente_id = auth.uid()
  )
);

-- Perfiles: cada usuario ve y actualiza el suyo.
-- El rol queda protegido por el grant de columnas de abajo,
-- para que un cliente no pueda autoasignarse admin.
alter table perfiles enable row level security;

create policy "Usuarios ven su propio perfil"
on perfiles for select
using (auth.uid() = id);

create policy "Usuarios actualizan su propio perfil"
on perfiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

revoke update on perfiles from authenticated;
grant update (nombre, telefono) on perfiles to authenticated;

-- ============================================
-- FUNCIONES Y TRIGGERS
-- ============================================

-- Chequea si el usuario autenticado es admin. security definer
-- para que pueda leer perfiles saltandose RLS (evita recursion
-- cuando otras tablas usan esta funcion en sus propias policies).
create function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from perfiles where id = auth.uid() and rol = 'admin'
  );
$$;

-- Crea automaticamente la fila de perfil (rol 'cliente') cuando
-- alguien se registra. El cliente nunca inserta su propio perfil
-- ni elige su rol. Nombre y telefono se copian desde la metadata
-- que manda signUp (options.data), porque en ese momento el
-- usuario todavia puede no tener sesion activa (si el proyecto
-- pide confirmar el correo) y no podria hacer un update via RLS.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfiles (id, rol, nombre, telefono)
  values (
    new.id,
    'cliente',
    new.raw_user_meta_data ->> 'nombre',
    new.raw_user_meta_data ->> 'telefono'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Crea un pedido completo (fila de pedidos + pedido_items + descuento
-- de stock) en un solo paso atomico. security definer porque el
-- cliente que compra no tiene permiso para editar variantes.stock
-- directo (esa regla es a proposito, para que nadie pueda escribir
-- cualquier valor ahi) -- esta funcion es la unica puerta angosta que
-- le permite restar stock, y solo si alcanza. Si algun item no tiene
-- stock suficiente, lanza una excepcion y Postgres deshace todo lo
-- que la funcion haya insertado en esa misma llamada (no queda ni el
-- pedido ni ningun item a medias).
-- p_items: jsonb con forma [{"varianteId": uuid, "cantidad": int, "precioUnitario": int}, ...]
create function public.crear_pedido(
  p_total integer,
  p_direccion text,
  p_comuna text,
  p_comuna_code text,
  p_calle text,
  p_numero text,
  p_depto text,
  p_destinatario_nombre text,
  p_destinatario_telefono text,
  p_destinatario_email text,
  p_servicio_type_code integer,
  p_retiro_oficina_code integer,
  p_retiro_oficina_nombre text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido_id uuid;
  v_item jsonb;
  v_variante_id uuid;
  v_cantidad integer;
  v_precio_unitario integer;
  v_nombre_producto text;
  v_talla text;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para comprar.';
  end if;

  insert into pedidos (
    cliente_id, estado, total, direccion, comuna, comuna_code, calle, numero, depto,
    destinatario_nombre, destinatario_telefono, destinatario_email,
    servicio_type_code, retiro_oficina_code, retiro_oficina_nombre
  ) values (
    auth.uid(), 'pagado', p_total, p_direccion, p_comuna, p_comuna_code, p_calle, p_numero, p_depto,
    p_destinatario_nombre, p_destinatario_telefono, p_destinatario_email,
    p_servicio_type_code, p_retiro_oficina_code, p_retiro_oficina_nombre
  )
  returning id into v_pedido_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;
    v_precio_unitario := (v_item ->> 'precioUnitario')::integer;

    update variantes
    set stock = stock - v_cantidad
    where id = v_variante_id and stock >= v_cantidad;

    if not found then
      select p.nombre, va.talla into v_nombre_producto, v_talla
      from variantes va join productos p on p.id = va.producto_id
      where va.id = v_variante_id;

      raise exception 'Sin stock suficiente de % (talla %).',
        coalesce(v_nombre_producto, 'producto'), coalesce(v_talla, '-');
    end if;

    insert into pedido_items (pedido_id, variante_id, cantidad, precio_unitario)
    values (v_pedido_id, v_variante_id, v_cantidad, v_precio_unitario);
  end loop;

  return v_pedido_id;
end;
$$;

revoke execute on function public.crear_pedido(
  integer, text, text, text, text, text, text, text, text, text, integer, integer, text, jsonb
) from public;

grant execute on function public.crear_pedido(
  integer, text, text, text, text, text, text, text, text, text, integer, integer, text, jsonb
) to authenticated;

-- ============================================
-- PERMISOS ADMIN (panel de administracion)
-- ============================================

-- Productos: solo admin crea/edita/elimina
create policy "Admins escriben productos"
on productos for insert
with check (public.is_admin());

create policy "Admins editan productos"
on productos for update
using (public.is_admin());

create policy "Admins eliminan productos"
on productos for delete
using (public.is_admin());

-- Variantes: solo admin escribe (lectura ya es publica)
create policy "Admins escriben variantes"
on variantes for insert
with check (public.is_admin());

create policy "Admins editan variantes"
on variantes for update
using (public.is_admin());

create policy "Admins eliminan variantes"
on variantes for delete
using (public.is_admin());

-- Imagenes de producto: solo admin escribe (lectura ya es publica)
create policy "Admins escriben imagenes de productos"
on producto_imagenes for insert
with check (public.is_admin());

create policy "Admins eliminan imagenes de productos"
on producto_imagenes for delete
using (public.is_admin());

-- Perfiles: admin ve todos (para mostrar el nombre del cliente en
-- el panel de pedidos -- sin esto, RLS le esconde al admin el perfil
-- de cualquiera que no sea el mismo, y el nombre nunca aparece)
create policy "Admins ven todos los perfiles"
on perfiles for select
using (public.is_admin());

-- Pedidos: admin ve todos y actualiza estado/seguimiento
create policy "Admins ven todos los pedidos"
on pedidos for select
using (public.is_admin());

create policy "Admins actualizan pedidos"
on pedidos for update
using (public.is_admin());

-- Pedido items: admin ve todos
create policy "Admins ven todos los items"
on pedido_items for select
using (public.is_admin());

-- Shows: solo admin crea/edita/elimina (lectura ya es publica)
create policy "Admins escriben shows"
on shows for insert
with check (public.is_admin());

create policy "Admins editan shows"
on shows for update
using (public.is_admin());

create policy "Admins eliminan shows"
on shows for delete
using (public.is_admin());

-- Configuracion musica: solo admin actualiza (fila unica, ya sembrada)
create policy "Admins actualizan configuracion musica"
on configuracion_musica for update
using (public.is_admin());

-- Hero slides: solo admin crea/edita/elimina (lectura ya es publica)
create policy "Admins escriben hero slides"
on hero_slides for insert
with check (public.is_admin());

create policy "Admins editan hero slides"
on hero_slides for update
using (public.is_admin());

create policy "Admins eliminan hero slides"
on hero_slides for delete
using (public.is_admin());

-- Configuracion hero: solo admin actualiza (fila unica, ya sembrada)
create policy "Admins actualizan configuracion hero"
on configuracion_hero for update
using (public.is_admin());

-- ============================================
-- STORAGE (Supabase Storage)
-- ============================================

-- Bucket publico para fotos de producto. La URL publica de cada
-- archivo queda registrada en producto_imagenes.url
insert into storage.buckets (id, name, public)
values ('productos', 'productos', true)
on conflict (id) do nothing;

create policy "Imagenes de productos visibles para todos (storage)"
on storage.objects for select
using (bucket_id = 'productos');

create policy "Admins suben imagenes de productos (storage)"
on storage.objects for insert
with check (bucket_id = 'productos' and public.is_admin());

create policy "Admins eliminan imagenes de productos (storage)"
on storage.objects for delete
using (bucket_id = 'productos' and public.is_admin());

-- Bucket publico para las imagenes del hero. La URL publica de cada
-- archivo queda registrada en hero_slides.url
insert into storage.buckets (id, name, public)
values ('hero', 'hero', true)
on conflict (id) do nothing;

create policy "Imagenes de hero visibles para todos (storage)"
on storage.objects for select
using (bucket_id = 'hero');

create policy "Admins suben imagenes de hero (storage)"
on storage.objects for insert
with check (bucket_id = 'hero' and public.is_admin());

create policy "Admins eliminan imagenes de hero (storage)"
on storage.objects for delete
using (bucket_id = 'hero' and public.is_admin());

-- ============================================
-- OFERTAS Y CÓDIGOS DE DESCUENTO
-- ============================================

-- Oferta de un producto: si precio_oferta no es null, ese es el
-- precio que se muestra y se cobra (con el precio normal tachado al
-- lado). oferta_hasta apaga la oferta sola al pasar esa fecha; si
-- queda en null, dura hasta que el admin la saque a mano.
alter table productos
  add column precio_oferta integer,
  add column oferta_hasta timestamp with time zone;

-- Códigos de descuento que el cliente ingresa en el checkout. A
-- propósito NO tiene policy de lectura pública (a diferencia de
-- productos) -- si un cliente pudiera leer esta tabla se filtrarían
-- todos los códigos existentes. La validación de un código pasa
-- siempre por una función (validar_codigo_descuento para la vista
-- previa, crear_pedido para aplicarlo de verdad), nunca por una
-- consulta directa del cliente.
create table codigos_descuento (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  tipo text not null, -- 'porcentaje' | 'monto_fijo'
  valor integer not null,
  -- si es false, el código se rechaza cuando el carrito tiene algún
  -- producto que ya está en oferta (evita descuento sobre descuento)
  permite_con_oferta boolean not null default false,
  monto_minimo integer,
  usos_maximos integer,
  usos_actuales integer not null default 0,
  vigente_hasta timestamp with time zone,
  activo boolean not null default true,
  created_at timestamp with time zone default now()
);

alter table codigos_descuento enable row level security;

create policy "Admins ven todos los códigos"
on codigos_descuento for select
using (public.is_admin());

create policy "Admins crean códigos"
on codigos_descuento for insert
with check (public.is_admin());

create policy "Admins editan códigos"
on codigos_descuento for update
using (public.is_admin());

create policy "Admins eliminan códigos"
on codigos_descuento for delete
using (public.is_admin());

-- Registra qué código (si hubo) se usó en cada pedido y cuánto
-- descontó, para que quede el historial aunque el código se borre.
alter table pedidos
  add column codigo_descuento text,
  add column descuento_aplicado integer not null default 0;

-- Vista previa de un código ANTES de pagar (para el botón "Aplicar"
-- del checkout) -- no descuenta usos_actuales, solo informa si es
-- válido y cuánto descontaría. security definer para poder leer
-- codigos_descuento pese a que esa tabla no tiene policy pública;
-- nunca devuelve la fila cruda, solo válido/monto/mensaje. Se puede
-- llamar sin sesión (anon) porque el checkout recién exige login al
-- pagar, no al probar un código.
create function public.validar_codigo_descuento(
  p_codigo text,
  p_subtotal integer,
  p_tiene_oferta boolean
)
returns table(valido boolean, descuento integer, mensaje text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_codigo record;
begin
  select * into v_codigo
  from codigos_descuento
  where codigo = upper(trim(p_codigo))
    and activo = true;

  if not found then
    return query select false, 0, 'El código no existe o ya no está activo.';
    return;
  end if;

  if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
    return query select false, 0, 'El código ya venció.';
    return;
  end if;

  if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
    return query select false, 0, 'El código alcanzó su límite de usos.';
    return;
  end if;

  if v_codigo.monto_minimo is not null and p_subtotal < v_codigo.monto_minimo then
    return query select false, 0, format('Este código requiere una compra mínima de $%s.', v_codigo.monto_minimo);
    return;
  end if;

  if p_tiene_oferta and not v_codigo.permite_con_oferta then
    return query select false, 0, 'Este código no se puede combinar con productos en oferta.';
    return;
  end if;

  return query select
    true,
    (case
      when v_codigo.tipo = 'porcentaje' then round(p_subtotal * v_codigo.valor / 100.0)::integer
      else least(v_codigo.valor, p_subtotal)
    end),
    'Código aplicado.';
end;
$$;

revoke execute on function public.validar_codigo_descuento(text, integer, boolean) from public;
grant execute on function public.validar_codigo_descuento(text, integer, boolean) to anon, authenticated;

-- crear_pedido cambia de forma (antes recibía el total ya calculado;
-- ahora recibe subtotal y costo de envío por separado, y valida el
-- código de descuento -- de verdad esta vez, incrementando usos_actuales
-- y dejando el monto en el pedido) -- hay que borrar la versión vieja
-- porque Postgres no la reemplaza sola cuando cambian los parámetros.
drop function if exists public.crear_pedido(
  integer, text, text, text, text, text, text, text, text, text, integer, integer, text, jsonb
);

create function public.crear_pedido(
  p_subtotal integer,
  p_costo_envio integer,
  p_direccion text,
  p_comuna text,
  p_comuna_code text,
  p_calle text,
  p_numero text,
  p_depto text,
  p_destinatario_nombre text,
  p_destinatario_telefono text,
  p_destinatario_email text,
  p_servicio_type_code integer,
  p_retiro_oficina_code integer,
  p_retiro_oficina_nombre text,
  p_items jsonb,
  p_codigo_descuento text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido_id uuid;
  v_item jsonb;
  v_variante_id uuid;
  v_cantidad integer;
  v_precio_unitario integer;
  v_nombre_producto text;
  v_talla text;
  v_codigo record;
  v_hay_oferta boolean := false;
  v_descuento integer := 0;
  v_codigo_normalizado text;
  v_total integer;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para comprar.';
  end if;

  -- ¿algún item del carrito es de un producto en oferta activa ahora
  -- mismo? Se recalcula acá adentro, nunca se confía en lo que diga
  -- el cliente -- es la misma razón por la que el stock se revisa
  -- adentro de esta función y no antes.
  select exists (
    select 1
    from jsonb_array_elements(p_items) it
    join variantes va on va.id = (it ->> 'varianteId')::uuid
    join productos p on p.id = va.producto_id
    where p.precio_oferta is not null
      and (p.oferta_hasta is null or p.oferta_hasta > now())
  ) into v_hay_oferta;

  if p_codigo_descuento is not null and trim(p_codigo_descuento) <> '' then
    v_codigo_normalizado := upper(trim(p_codigo_descuento));

    select * into v_codigo
    from codigos_descuento
    where codigo = v_codigo_normalizado
      and activo = true
    for update;

    if not found then
      raise exception 'El código de descuento no existe o ya no está activo.';
    end if;

    if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
      raise exception 'El código de descuento ya venció.';
    end if;

    if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
      raise exception 'El código de descuento alcanzó su límite de usos.';
    end if;

    if v_codigo.monto_minimo is not null and p_subtotal < v_codigo.monto_minimo then
      raise exception 'El código requiere una compra mínima de %.', v_codigo.monto_minimo;
    end if;

    if v_hay_oferta and not v_codigo.permite_con_oferta then
      raise exception 'Este código no se puede combinar con productos en oferta.';
    end if;

    v_descuento := case
      when v_codigo.tipo = 'porcentaje' then round(p_subtotal * v_codigo.valor / 100.0)::integer
      else least(v_codigo.valor, p_subtotal)
    end;

    update codigos_descuento set usos_actuales = usos_actuales + 1 where id = v_codigo.id;
  end if;

  v_total := greatest(0, p_subtotal - v_descuento) + p_costo_envio;

  insert into pedidos (
    cliente_id, estado, total, direccion, comuna, comuna_code, calle, numero, depto,
    destinatario_nombre, destinatario_telefono, destinatario_email,
    servicio_type_code, retiro_oficina_code, retiro_oficina_nombre,
    codigo_descuento, descuento_aplicado
  ) values (
    auth.uid(), 'pagado', v_total, p_direccion, p_comuna, p_comuna_code, p_calle, p_numero, p_depto,
    p_destinatario_nombre, p_destinatario_telefono, p_destinatario_email,
    p_servicio_type_code, p_retiro_oficina_code, p_retiro_oficina_nombre,
    case when v_descuento > 0 then v_codigo_normalizado else null end, v_descuento
  )
  returning id into v_pedido_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;
    v_precio_unitario := (v_item ->> 'precioUnitario')::integer;

    update variantes
    set stock = stock - v_cantidad
    where id = v_variante_id and stock >= v_cantidad;

    if not found then
      select p.nombre, va.talla into v_nombre_producto, v_talla
      from variantes va join productos p on p.id = va.producto_id
      where va.id = v_variante_id;

      raise exception 'Sin stock suficiente de % (talla %).',
        coalesce(v_nombre_producto, 'producto'), coalesce(v_talla, '-');
    end if;

    insert into pedido_items (pedido_id, variante_id, cantidad, precio_unitario)
    values (v_pedido_id, v_variante_id, v_cantidad, v_precio_unitario);
  end loop;

  return v_pedido_id;
end;
$$;

revoke execute on function public.crear_pedido(
  integer, integer, text, text, text, text, text, text, text, text, text, integer, integer, text, jsonb, text
) from public;

grant execute on function public.crear_pedido(
  integer, integer, text, text, text, text, text, text, text, text, text, integer, integer, text, jsonb, text
) to authenticated;

-- Tope máximo de descuento por código -- sobre todo para códigos de
-- porcentaje (un 20% sin tope en una compra grande puede ser
-- cualquier cosa). Null = sin tope. No cambia los parámetros de las
-- funciones, así que create or replace alcanza (no hace falta drop).
alter table codigos_descuento
  add column tope_maximo integer;

create or replace function public.validar_codigo_descuento(
  p_codigo text,
  p_subtotal integer,
  p_tiene_oferta boolean
)
returns table(valido boolean, descuento integer, mensaje text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_codigo record;
  v_descuento integer;
begin
  select * into v_codigo
  from codigos_descuento
  where codigo = upper(trim(p_codigo))
    and activo = true;

  if not found then
    return query select false, 0, 'El código no existe o ya no está activo.';
    return;
  end if;

  if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
    return query select false, 0, 'El código ya venció.';
    return;
  end if;

  if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
    return query select false, 0, 'El código alcanzó su límite de usos.';
    return;
  end if;

  if v_codigo.monto_minimo is not null and p_subtotal < v_codigo.monto_minimo then
    return query select false, 0, format('Este código requiere una compra mínima de $%s.', v_codigo.monto_minimo);
    return;
  end if;

  if p_tiene_oferta and not v_codigo.permite_con_oferta then
    return query select false, 0, 'Este código no se puede combinar con productos en oferta.';
    return;
  end if;

  v_descuento := case
    when v_codigo.tipo = 'porcentaje' then round(p_subtotal * v_codigo.valor / 100.0)::integer
    else least(v_codigo.valor, p_subtotal)
  end;

  if v_codigo.tope_maximo is not null then
    v_descuento := least(v_descuento, v_codigo.tope_maximo);
  end if;

  return query select true, v_descuento, 'Código aplicado.';
end;
$$;

create or replace function public.crear_pedido(
  p_subtotal integer,
  p_costo_envio integer,
  p_direccion text,
  p_comuna text,
  p_comuna_code text,
  p_calle text,
  p_numero text,
  p_depto text,
  p_destinatario_nombre text,
  p_destinatario_telefono text,
  p_destinatario_email text,
  p_servicio_type_code integer,
  p_retiro_oficina_code integer,
  p_retiro_oficina_nombre text,
  p_items jsonb,
  p_codigo_descuento text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido_id uuid;
  v_item jsonb;
  v_variante_id uuid;
  v_cantidad integer;
  v_precio_unitario integer;
  v_nombre_producto text;
  v_talla text;
  v_codigo record;
  v_hay_oferta boolean := false;
  v_descuento integer := 0;
  v_codigo_normalizado text;
  v_total integer;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para comprar.';
  end if;

  select exists (
    select 1
    from jsonb_array_elements(p_items) it
    join variantes va on va.id = (it ->> 'varianteId')::uuid
    join productos p on p.id = va.producto_id
    where p.precio_oferta is not null
      and (p.oferta_hasta is null or p.oferta_hasta > now())
  ) into v_hay_oferta;

  if p_codigo_descuento is not null and trim(p_codigo_descuento) <> '' then
    v_codigo_normalizado := upper(trim(p_codigo_descuento));

    select * into v_codigo
    from codigos_descuento
    where codigo = v_codigo_normalizado
      and activo = true
    for update;

    if not found then
      raise exception 'El código de descuento no existe o ya no está activo.';
    end if;

    if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
      raise exception 'El código de descuento ya venció.';
    end if;

    if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
      raise exception 'El código de descuento alcanzó su límite de usos.';
    end if;

    if v_codigo.monto_minimo is not null and p_subtotal < v_codigo.monto_minimo then
      raise exception 'El código requiere una compra mínima de %.', v_codigo.monto_minimo;
    end if;

    if v_hay_oferta and not v_codigo.permite_con_oferta then
      raise exception 'Este código no se puede combinar con productos en oferta.';
    end if;

    v_descuento := case
      when v_codigo.tipo = 'porcentaje' then round(p_subtotal * v_codigo.valor / 100.0)::integer
      else least(v_codigo.valor, p_subtotal)
    end;

    if v_codigo.tope_maximo is not null then
      v_descuento := least(v_descuento, v_codigo.tope_maximo);
    end if;

    update codigos_descuento set usos_actuales = usos_actuales + 1 where id = v_codigo.id;
  end if;

  v_total := greatest(0, p_subtotal - v_descuento) + p_costo_envio;

  insert into pedidos (
    cliente_id, estado, total, direccion, comuna, comuna_code, calle, numero, depto,
    destinatario_nombre, destinatario_telefono, destinatario_email,
    servicio_type_code, retiro_oficina_code, retiro_oficina_nombre,
    codigo_descuento, descuento_aplicado
  ) values (
    auth.uid(), 'pagado', v_total, p_direccion, p_comuna, p_comuna_code, p_calle, p_numero, p_depto,
    p_destinatario_nombre, p_destinatario_telefono, p_destinatario_email,
    p_servicio_type_code, p_retiro_oficina_code, p_retiro_oficina_nombre,
    case when v_descuento > 0 then v_codigo_normalizado else null end, v_descuento
  )
  returning id into v_pedido_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;
    v_precio_unitario := (v_item ->> 'precioUnitario')::integer;

    update variantes
    set stock = stock - v_cantidad
    where id = v_variante_id and stock >= v_cantidad;

    if not found then
      select p.nombre, va.talla into v_nombre_producto, v_talla
      from variantes va join productos p on p.id = va.producto_id
      where va.id = v_variante_id;

      raise exception 'Sin stock suficiente de % (talla %).',
        coalesce(v_nombre_producto, 'producto'), coalesce(v_talla, '-');
    end if;

    insert into pedido_items (pedido_id, variante_id, cantidad, precio_unitario)
    values (v_pedido_id, v_variante_id, v_cantidad, v_precio_unitario);
  end loop;

  return v_pedido_id;
end;
$$;

-- ============================================
-- BIOGRAFÍA (secciones alternadas + galería)
-- ============================================

-- Cada fila es una "era" de la biografía (año, título, texto e
-- imagen), mostradas alternando foto/texto de lado en la página
-- pública, en el orden de la columna orden. El archivo vive en
-- Supabase Storage, bucket "biografia".
create table biografia_fases (
  id uuid primary key default gen_random_uuid(),
  year text not null,
  titulo text not null,
  texto text not null,
  foto_url text,
  orden integer not null default 0,
  created_at timestamp with time zone default now()
);

-- Fotos de la sección de galería al final de la biografía.
create table biografia_galeria (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  orden integer not null default 0,
  created_at timestamp with time zone default now()
);

alter table biografia_fases enable row level security;
alter table biografia_galeria enable row level security;

create policy "Biografia fases visibles para todos"
on biografia_fases for select
using (true);

create policy "Biografia galeria visible para todos"
on biografia_galeria for select
using (true);

create policy "Admins escriben biografia fases"
on biografia_fases for insert
with check (public.is_admin());

create policy "Admins editan biografia fases"
on biografia_fases for update
using (public.is_admin());

create policy "Admins eliminan biografia fases"
on biografia_fases for delete
using (public.is_admin());

create policy "Admins escriben biografia galeria"
on biografia_galeria for insert
with check (public.is_admin());

create policy "Admins eliminan biografia galeria"
on biografia_galeria for delete
using (public.is_admin());

-- Bucket publico para las imagenes de biografia (fases + galeria).
insert into storage.buckets (id, name, public)
values ('biografia', 'biografia', true)
on conflict (id) do nothing;

create policy "Imagenes de biografia visibles para todos (storage)"
on storage.objects for select
using (bucket_id = 'biografia');

create policy "Admins suben imagenes de biografia (storage)"
on storage.objects for insert
with check (bucket_id = 'biografia' and public.is_admin());

create policy "Admins eliminan imagenes de biografia (storage)"
on storage.objects for delete
using (bucket_id = 'biografia' and public.is_admin());

-- Recuerda si la oferta rápida (desde la fila del listado de
-- productos) se cargó como % o como $ fijo, para poder mostrar el
-- mismo tipo la próxima vez que se abre el editor -- precio_oferta ya
-- guarda el precio final calculado y sigue siendo lo único que usan
-- catálogo/ficha/carrito. Si la oferta se edita desde el formulario
-- completo de producto (que solo pide el precio final), estas dos
-- columnas se limpian a null porque ya no se sabe con qué tipo se
-- originó.
alter table productos
  add column oferta_tipo text check (oferta_tipo in ('porcentaje', 'monto_fijo')),
  add column oferta_valor integer;

-- Punto focal horizontal (0-100, % desde la izquierda) que usa cada
-- imagen del hero solo en mobile. En desktop el contenedor es ancho
-- y "object-top" (centrado) siempre se ve bien, pero en mobile el
-- contenedor es angosto y si el sujeto de la foto no está centrado,
-- object-cover lo corta -- 50 (centro) es el comportamiento anterior,
-- así que no cambia nada hasta que el admin lo ajuste por imagen.
alter table hero_slides
  add column foco_movil_x smallint not null default 50
    check (foco_movil_x between 0 and 100);

-- Afiche/imagen por show (opcional). El archivo vive en Supabase
-- Storage, bucket "shows". Falta agregar el input de subida en el
-- panel admin (formulario de shows) para poder cargar esta imagen.
alter table shows
  add column imagen_url text;

insert into storage.buckets (id, name, public)
values ('shows', 'shows', true)
on conflict (id) do nothing;

create policy "Imagenes de shows visibles para todos (storage)"
on storage.objects for select
using (bucket_id = 'shows');

create policy "Admins suben imagenes de shows (storage)"
on storage.objects for insert
with check (bucket_id = 'shows' and public.is_admin());

create policy "Admins eliminan imagenes de shows (storage)"
on storage.objects for delete
using (bucket_id = 'shows' and public.is_admin());

-- ============================================
-- TOPE DE CLIENTES DISTINTOS POR CÓDIGO DE DESCUENTO
-- ============================================

-- Límite de clientes distintos que pueden usar un código ("los
-- primeros N"). Se cuenta por cliente_id único en pedidos, no por
-- cantidad de usos: un cliente que ya lo usó antes puede seguir
-- usándolo (sujeto igual a usos_maximos), pero un cliente nuevo ya
-- no puede empezar a usarlo una vez alcanzado el tope. null = sin
-- límite de clientes.
alter table codigos_descuento
  add column usuarios_maximos integer;

create or replace function public.validar_codigo_descuento(
  p_codigo text,
  p_subtotal integer,
  p_tiene_oferta boolean
)
returns table(valido boolean, descuento integer, mensaje text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_codigo record;
  v_descuento integer;
begin
  select * into v_codigo
  from codigos_descuento
  where codigo = upper(trim(p_codigo))
    and activo = true;

  if not found then
    return query select false, 0, 'El código no existe o ya no está activo.';
    return;
  end if;

  if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
    return query select false, 0, 'El código ya venció.';
    return;
  end if;

  if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
    return query select false, 0, 'El código alcanzó su límite de usos.';
    return;
  end if;

  if v_codigo.usuarios_maximos is not null
     and not exists (
       select 1 from pedidos
       where codigo_descuento = v_codigo.codigo and cliente_id = auth.uid()
     )
     and (
       select count(distinct cliente_id) from pedidos where codigo_descuento = v_codigo.codigo
     ) >= v_codigo.usuarios_maximos
  then
    return query select false, 0, 'Este código ya alcanzó el límite de clientes que pueden usarlo.';
    return;
  end if;

  if v_codigo.monto_minimo is not null and p_subtotal < v_codigo.monto_minimo then
    return query select false, 0, format('Este código requiere una compra mínima de $%s.', v_codigo.monto_minimo);
    return;
  end if;

  if p_tiene_oferta and not v_codigo.permite_con_oferta then
    return query select false, 0, 'Este código no se puede combinar con productos en oferta.';
    return;
  end if;

  v_descuento := case
    when v_codigo.tipo = 'porcentaje' then round(p_subtotal * v_codigo.valor / 100.0)::integer
    else least(v_codigo.valor, p_subtotal)
  end;

  if v_codigo.tope_maximo is not null then
    v_descuento := least(v_descuento, v_codigo.tope_maximo);
  end if;

  return query select true, v_descuento, 'Código aplicado.';
end;
$$;

create or replace function public.crear_pedido(
  p_subtotal integer,
  p_costo_envio integer,
  p_direccion text,
  p_comuna text,
  p_comuna_code text,
  p_calle text,
  p_numero text,
  p_depto text,
  p_destinatario_nombre text,
  p_destinatario_telefono text,
  p_destinatario_email text,
  p_servicio_type_code integer,
  p_retiro_oficina_code integer,
  p_retiro_oficina_nombre text,
  p_items jsonb,
  p_codigo_descuento text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido_id uuid;
  v_item jsonb;
  v_variante_id uuid;
  v_cantidad integer;
  v_precio_unitario integer;
  v_nombre_producto text;
  v_talla text;
  v_codigo record;
  v_hay_oferta boolean := false;
  v_descuento integer := 0;
  v_codigo_normalizado text;
  v_total integer;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para comprar.';
  end if;

  select exists (
    select 1
    from jsonb_array_elements(p_items) it
    join variantes va on va.id = (it ->> 'varianteId')::uuid
    join productos p on p.id = va.producto_id
    where p.precio_oferta is not null
      and (p.oferta_hasta is null or p.oferta_hasta > now())
  ) into v_hay_oferta;

  if p_codigo_descuento is not null and trim(p_codigo_descuento) <> '' then
    v_codigo_normalizado := upper(trim(p_codigo_descuento));

    select * into v_codigo
    from codigos_descuento
    where codigo = v_codigo_normalizado
      and activo = true
    for update;

    if not found then
      raise exception 'El código de descuento no existe o ya no está activo.';
    end if;

    if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
      raise exception 'El código de descuento ya venció.';
    end if;

    if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
      raise exception 'El código de descuento alcanzó su límite de usos.';
    end if;

    if v_codigo.usuarios_maximos is not null
       and not exists (
         select 1 from pedidos
         where codigo_descuento = v_codigo.codigo and cliente_id = auth.uid()
       )
       and (
         select count(distinct cliente_id) from pedidos where codigo_descuento = v_codigo.codigo
       ) >= v_codigo.usuarios_maximos
    then
      raise exception 'Este código de descuento alcanzó el límite de clientes que pueden usarlo.';
    end if;

    if v_codigo.monto_minimo is not null and p_subtotal < v_codigo.monto_minimo then
      raise exception 'El código requiere una compra mínima de %.', v_codigo.monto_minimo;
    end if;

    if v_hay_oferta and not v_codigo.permite_con_oferta then
      raise exception 'Este código no se puede combinar con productos en oferta.';
    end if;

    v_descuento := case
      when v_codigo.tipo = 'porcentaje' then round(p_subtotal * v_codigo.valor / 100.0)::integer
      else least(v_codigo.valor, p_subtotal)
    end;

    if v_codigo.tope_maximo is not null then
      v_descuento := least(v_descuento, v_codigo.tope_maximo);
    end if;

    update codigos_descuento set usos_actuales = usos_actuales + 1 where id = v_codigo.id;
  end if;

  v_total := greatest(0, p_subtotal - v_descuento) + p_costo_envio;

  insert into pedidos (
    cliente_id, estado, total, direccion, comuna, comuna_code, calle, numero, depto,
    destinatario_nombre, destinatario_telefono, destinatario_email,
    servicio_type_code, retiro_oficina_code, retiro_oficina_nombre,
    codigo_descuento, descuento_aplicado
  ) values (
    auth.uid(), 'pagado', v_total, p_direccion, p_comuna, p_comuna_code, p_calle, p_numero, p_depto,
    p_destinatario_nombre, p_destinatario_telefono, p_destinatario_email,
    p_servicio_type_code, p_retiro_oficina_code, p_retiro_oficina_nombre,
    case when v_descuento > 0 then v_codigo_normalizado else null end, v_descuento
  )
  returning id into v_pedido_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;
    v_precio_unitario := (v_item ->> 'precioUnitario')::integer;

    update variantes
    set stock = stock - v_cantidad
    where id = v_variante_id and stock >= v_cantidad;

    if not found then
      select p.nombre, va.talla into v_nombre_producto, v_talla
      from variantes va join productos p on p.id = va.producto_id
      where va.id = v_variante_id;

      raise exception 'Sin stock suficiente de % (talla %).',
        coalesce(v_nombre_producto, 'producto'), coalesce(v_talla, '-');
    end if;

    insert into pedido_items (pedido_id, variante_id, cantidad, precio_unitario)
    values (v_pedido_id, v_variante_id, v_cantidad, v_precio_unitario);
  end loop;

  return v_pedido_id;
end;
$$;

-- Título del show (antes venía fijo como "Aerstame" en el frontend).
-- Se guarda editable por show, con "Aerstame" como default para no
-- romper los shows ya cargados.
alter table shows
  add column titulo text not null default 'Aerstame';

-- Hora del show (opcional, formato libre tipo "20:00"). Separada de
-- fecha (que sigue siendo solo la fecha) para no tener que migrar
-- fecha a timestamp ni tocar el resto de la lógica de orden/formato.
alter table shows
  add column hora text;

-- Segundo video de YouTube para la pagina de musica (ahora se
-- muestran 2 videos en vez de 1), editable desde el panel admin
-- (formulario de musica) junto al link principal.
alter table configuracion_musica
  add column youtube_url_2 text;

-- Medidas de la prenda por talla (ancho, largo, manga, etc.), para
-- que el front arme una guía de tallas. Lista libre de pares
-- etiqueta/valor -- no todas las prendas necesitan las mismas
-- medidas (una polera no mide lo mismo que un gorro), así que en vez
-- de columnas fijas queda como jsonb: [{"etiqueta":"Ancho","valor":"50 cm"}, ...].
alter table variantes
  add column medidas jsonb not null default '[]'::jsonb;

-- ============================================
-- GETNET: pago real (ambiente de pruebas)
-- ============================================
-- Los pedidos ahora pasan por 'pendiente_pago' antes de 'pagado' (o
-- terminan en 'fallido' si Getnet rechaza o el cliente abandona el
-- pago). crear_pedido() queda como código muerto -- no se borra, pero
-- se le quita el permiso para que ninguna sesión logueada pueda
-- seguir llamándola directo y marcar un pedido "pagado" gratis.
revoke execute on function public.crear_pedido(
  integer, integer, text, text, text, text, text, text, text, text, text, integer, integer, text, jsonb, text
) from authenticated;

alter table pedidos
  add column getnet_request_id text,
  add column getnet_referencia text,
  add column getnet_estado text,
  add column getnet_confirmado_en timestamptz;

-- Idéntica a crear_pedido(), salvo que: (a) el pedido queda en
-- 'pendiente_pago' en vez de 'pagado' -- recién se confirma cuando
-- Getnet confirma el pago --, y (b) los chequeos de cupo del código
-- de descuento excluyen pedidos 'fallido', porque si no un pago
-- rechazado le costaría el cupo al cliente para siempre y reduciría
-- el cupo global del código por pedidos que nunca se pagaron. El
-- stock se reserva aquí mismo (igual que antes) para no vender dos
-- veces la última unidad mientras alguien está pagando en Getnet;
-- fallar_pedido_pendiente() lo devuelve si el pago no se completa.
create function public.crear_pedido_pendiente(
  p_subtotal integer,
  p_costo_envio integer,
  p_direccion text,
  p_comuna text,
  p_comuna_code text,
  p_calle text,
  p_numero text,
  p_depto text,
  p_destinatario_nombre text,
  p_destinatario_telefono text,
  p_destinatario_email text,
  p_servicio_type_code integer,
  p_retiro_oficina_code integer,
  p_retiro_oficina_nombre text,
  p_items jsonb,
  p_codigo_descuento text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido_id uuid;
  v_item jsonb;
  v_variante_id uuid;
  v_cantidad integer;
  v_precio_unitario integer;
  v_nombre_producto text;
  v_talla text;
  v_codigo record;
  v_hay_oferta boolean := false;
  v_descuento integer := 0;
  v_codigo_normalizado text;
  v_total integer;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para comprar.';
  end if;

  select exists (
    select 1
    from jsonb_array_elements(p_items) it
    join variantes va on va.id = (it ->> 'varianteId')::uuid
    join productos p on p.id = va.producto_id
    where p.precio_oferta is not null
      and (p.oferta_hasta is null or p.oferta_hasta > now())
  ) into v_hay_oferta;

  if p_codigo_descuento is not null and trim(p_codigo_descuento) <> '' then
    v_codigo_normalizado := upper(trim(p_codigo_descuento));

    select * into v_codigo
    from codigos_descuento
    where codigo = v_codigo_normalizado
      and activo = true
    for update;

    if not found then
      raise exception 'El código de descuento no existe o ya no está activo.';
    end if;

    if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
      raise exception 'El código de descuento ya venció.';
    end if;

    if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
      raise exception 'El código de descuento alcanzó su límite de usos.';
    end if;

    if v_codigo.usuarios_maximos is not null
       and not exists (
         select 1 from pedidos
         where codigo_descuento = v_codigo.codigo and cliente_id = auth.uid() and estado <> 'fallido'
       )
       and (
         select count(distinct cliente_id) from pedidos
         where codigo_descuento = v_codigo.codigo and estado <> 'fallido'
       ) >= v_codigo.usuarios_maximos
    then
      raise exception 'Este código de descuento alcanzó el límite de clientes que pueden usarlo.';
    end if;

    if v_codigo.monto_minimo is not null and p_subtotal < v_codigo.monto_minimo then
      raise exception 'El código requiere una compra mínima de %.', v_codigo.monto_minimo;
    end if;

    if v_hay_oferta and not v_codigo.permite_con_oferta then
      raise exception 'Este código no se puede combinar con productos en oferta.';
    end if;

    v_descuento := case
      when v_codigo.tipo = 'porcentaje' then round(p_subtotal * v_codigo.valor / 100.0)::integer
      else least(v_codigo.valor, p_subtotal)
    end;

    if v_codigo.tope_maximo is not null then
      v_descuento := least(v_descuento, v_codigo.tope_maximo);
    end if;

    update codigos_descuento set usos_actuales = usos_actuales + 1 where id = v_codigo.id;
  end if;

  v_total := greatest(0, p_subtotal - v_descuento) + p_costo_envio;

  insert into pedidos (
    cliente_id, estado, total, direccion, comuna, comuna_code, calle, numero, depto,
    destinatario_nombre, destinatario_telefono, destinatario_email,
    servicio_type_code, retiro_oficina_code, retiro_oficina_nombre,
    codigo_descuento, descuento_aplicado
  ) values (
    auth.uid(), 'pendiente_pago', v_total, p_direccion, p_comuna, p_comuna_code, p_calle, p_numero, p_depto,
    p_destinatario_nombre, p_destinatario_telefono, p_destinatario_email,
    p_servicio_type_code, p_retiro_oficina_code, p_retiro_oficina_nombre,
    case when v_descuento > 0 then v_codigo_normalizado else null end, v_descuento
  )
  returning id into v_pedido_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;
    v_precio_unitario := (v_item ->> 'precioUnitario')::integer;

    update variantes
    set stock = stock - v_cantidad
    where id = v_variante_id and stock >= v_cantidad;

    if not found then
      select p.nombre, va.talla into v_nombre_producto, v_talla
      from variantes va join productos p on p.id = va.producto_id
      where va.id = v_variante_id;

      raise exception 'Sin stock suficiente de % (talla %).',
        coalesce(v_nombre_producto, 'producto'), coalesce(v_talla, '-');
    end if;

    insert into pedido_items (pedido_id, variante_id, cantidad, precio_unitario)
    values (v_pedido_id, v_variante_id, v_cantidad, v_precio_unitario);
  end loop;

  return v_pedido_id;
end;
$$;

revoke execute on function public.crear_pedido_pendiente(
  integer, integer, text, text, text, text, text, text, text, text, text, integer, integer, text, jsonb, text
) from public;

grant execute on function public.crear_pedido_pendiente(
  integer, integer, text, text, text, text, text, text, text, text, text, integer, integer, text, jsonb, text
) to authenticated;

-- Confirma el pago de un pedido pendiente. Solo la llama nuestro
-- propio código server-side (rutas /api/getnet/*, el webhook, el
-- cron de limpieza) después de haber consultado el estado directo en
-- Getnet -- nunca se confía en el monto/estado que mande el
-- navegador ni el payload crudo del webhook. Idempotente (si ya
-- estaba 'pagado' devuelve false sin error) porque el retorno del
-- navegador, el webhook y el cron pueden llegar casi a la vez para
-- el mismo pedido; el "for update" bloquea la fila mientras dura la
-- transacción, así que el segundo que llega ve el estado ya
-- actualizado por el primero.
create function public.confirmar_pago_pedido(
  p_pedido_id uuid,
  p_referencia_getnet text,
  p_monto_pagado integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer;
  v_estado text;
begin
  select total, estado into v_total, v_estado
  from pedidos where id = p_pedido_id
  for update;

  if not found then
    raise exception 'Pedido % no existe.', p_pedido_id;
  end if;

  if v_estado = 'pagado' then
    return false;
  end if;

  if v_estado <> 'pendiente_pago' then
    raise exception 'El pedido % no está pendiente de pago (estado actual: %).', p_pedido_id, v_estado;
  end if;

  if p_monto_pagado <> v_total then
    raise exception 'El monto pagado (%) no coincide con el total del pedido (%).', p_monto_pagado, v_total;
  end if;

  update pedidos
  set estado = 'pagado',
      getnet_referencia = p_referencia_getnet,
      getnet_estado = 'APPROVED',
      getnet_confirmado_en = now()
  where id = p_pedido_id;

  return true;
end;
$$;

revoke execute on function public.confirmar_pago_pedido(uuid, text, integer) from public;
grant execute on function public.confirmar_pago_pedido(uuid, text, integer) to service_role;

-- Marca un pedido pendiente como fallido (pago rechazado o
-- abandonado) y deshace lo que crear_pedido_pendiente() reservó:
-- devuelve el stock y libera el cupo del código de descuento, si se
-- usó uno. Mismo motivo de idempotencia que confirmar_pago_pedido().
create function public.fallar_pedido_pendiente(p_pedido_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
  v_codigo text;
begin
  select estado, codigo_descuento into v_estado, v_codigo
  from pedidos where id = p_pedido_id
  for update;

  if not found then
    raise exception 'Pedido % no existe.', p_pedido_id;
  end if;

  if v_estado <> 'pendiente_pago' then
    return false;
  end if;

  update pedidos
  set estado = 'fallido',
      getnet_estado = 'REJECTED',
      getnet_confirmado_en = now()
  where id = p_pedido_id;

  update variantes v
  set stock = v.stock + pi.cantidad
  from pedido_items pi
  where pi.pedido_id = p_pedido_id and v.id = pi.variante_id;

  if v_codigo is not null then
    update codigos_descuento
    set usos_actuales = greatest(0, usos_actuales - 1)
    where codigo = v_codigo;
  end if;

  return true;
end;
$$;

revoke execute on function public.fallar_pedido_pendiente(uuid) from public;
grant execute on function public.fallar_pedido_pendiente(uuid) to service_role;

-- ============================================================
-- Envíos con Envia.com (capa src/lib/shipping) -- 2026-12-16
-- ============================================================
-- Reemplaza la cotización de Chilexpress del checkout. Los datos
-- propios de Chilexpress (comuna_code, servicio_type_code,
-- retiro_oficina_*, etiqueta_chilexpress) se dejan en la tabla para
-- no perder pedidos antiguos, pero los pedidos nuevos ya no los usan.

-- Datos del envío de cada pedido.
--   region_code: código de 2 letras de la región (catálogo de Envia).
--   proveedor_envio / courier / servicio_envio: qué se cotizó y se
--     usará para la guía ("envia" / "starken" / "normal", etc.).
--   costo_envio: lo que pagó el cliente por el envío.
--   costo_envio_real: lo que cobró Envia al generar la guía (puede
--     diferir; la diferencia la absorbe el negocio).
--   estado_guia: pendiente | generada | sin_saldo | error. "sin_saldo"
--     y "error" NO afectan el estado del pago: el pedido sigue pagado
--     y la guía se reintenta desde el panel.
alter table pedidos
  add column region_code text,
  add column proveedor_envio text,
  add column courier text,
  add column servicio_envio text,
  add column costo_envio integer,
  add column costo_envio_real integer,
  add column cotizacion_envio_id uuid,
  add column envio_id text,
  add column etiqueta_url text,
  add column tracking_url text,
  add column estado_guia text not null default 'pendiente'
    check (estado_guia in ('pendiente', 'generada', 'sin_saldo', 'error')),
  add column error_guia text,
  add column guia_generada_en timestamptz;

-- Cotizaciones de envío hechas en el servidor. El checkout recibe el
-- id de cada opción y crear_pedido_pendiente toma el precio de aquí,
-- así el navegador no puede cambiar el costo del envío. Vencen a los
-- 30 minutos y se marcan usadas al crear el pedido.
create table cotizaciones_envio (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  region_code text not null,
  comuna text not null,
  proveedor text not null,
  courier text not null,
  servicio text not null,
  descripcion text not null,
  precio integer not null check (precio >= 0),
  plazo text,
  usada boolean not null default false,
  expira_en timestamptz not null default now() + interval '30 minutes',
  created_at timestamptz not null default now()
);

create index cotizaciones_envio_usuario_idx on cotizaciones_envio (usuario_id, created_at desc);

-- RLS: solo el servidor (service_role) crea cotizaciones; el cliente
-- puede leer las suyas. Nadie las modifica desde el navegador.
alter table cotizaciones_envio enable row level security;

create policy "Clientes ven sus propias cotizaciones de envio"
  on cotizaciones_envio for select
  using (auth.uid() = usuario_id);

create policy "Admins ven todas las cotizaciones de envio"
  on cotizaciones_envio for select
  using (public.is_admin());

-- Nueva versión de crear_pedido_pendiente: recibe el id de la
-- cotización de envío en vez del monto, y la región/comuna en vez de
-- los códigos de Chilexpress. Se borra la versión anterior para que
-- no quede una puerta que acepte el costo de envío desde el navegador.
drop function if exists public.crear_pedido_pendiente(
  integer, integer, text, text, text, text, text, text, text, text, text, integer, integer, text, jsonb, text
);

create function public.crear_pedido_pendiente(
  p_subtotal integer,
  p_cotizacion_envio_id uuid,
  p_direccion text,
  p_region_code text,
  p_comuna text,
  p_calle text,
  p_numero text,
  p_depto text,
  p_destinatario_nombre text,
  p_destinatario_telefono text,
  p_destinatario_email text,
  p_items jsonb,
  p_codigo_descuento text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido_id uuid;
  v_item jsonb;
  v_variante_id uuid;
  v_cantidad integer;
  v_precio_unitario integer;
  v_nombre_producto text;
  v_talla text;
  v_codigo record;
  v_hay_oferta boolean := false;
  v_descuento integer := 0;
  v_codigo_normalizado text;
  v_total integer;
  v_cot record;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para comprar.';
  end if;

  -- El costo de envío sale de una cotización hecha en el servidor
  -- (/api/envios/cotizar), nunca de un monto enviado por el navegador.
  -- Debe ser del mismo usuario, no estar vencida ni usada, y ser para
  -- la misma región y comuna del pedido.
  select * into v_cot
  from cotizaciones_envio
  where id = p_cotizacion_envio_id
    and usuario_id = auth.uid()
    and usada = false
    and expira_en > now()
  for update;

  if not found then
    raise exception 'La cotización de envío venció. Vuelve a elegir el envío.';
  end if;

  if v_cot.region_code <> p_region_code or v_cot.comuna <> p_comuna then
    raise exception 'La cotización de envío no corresponde a la dirección indicada.';
  end if;

  update cotizaciones_envio set usada = true where id = v_cot.id;

  select exists (
    select 1
    from jsonb_array_elements(p_items) it
    join variantes va on va.id = (it ->> 'varianteId')::uuid
    join productos p on p.id = va.producto_id
    where p.precio_oferta is not null
      and (p.oferta_hasta is null or p.oferta_hasta > now())
  ) into v_hay_oferta;

  if p_codigo_descuento is not null and trim(p_codigo_descuento) <> '' then
    v_codigo_normalizado := upper(trim(p_codigo_descuento));

    select * into v_codigo
    from codigos_descuento
    where codigo = v_codigo_normalizado
      and activo = true
    for update;

    if not found then
      raise exception 'El código de descuento no existe o ya no está activo.';
    end if;

    if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
      raise exception 'El código de descuento ya venció.';
    end if;

    if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
      raise exception 'El código de descuento alcanzó su límite de usos.';
    end if;

    if v_codigo.usuarios_maximos is not null
       and not exists (
         select 1 from pedidos
         where codigo_descuento = v_codigo.codigo and cliente_id = auth.uid() and estado <> 'fallido'
       )
       and (
         select count(distinct cliente_id) from pedidos
         where codigo_descuento = v_codigo.codigo and estado <> 'fallido'
       ) >= v_codigo.usuarios_maximos
    then
      raise exception 'Este código de descuento alcanzó el límite de clientes que pueden usarlo.';
    end if;

    if v_codigo.monto_minimo is not null and p_subtotal < v_codigo.monto_minimo then
      raise exception 'El código requiere una compra mínima de %.', v_codigo.monto_minimo;
    end if;

    if v_hay_oferta and not v_codigo.permite_con_oferta then
      raise exception 'Este código no se puede combinar con productos en oferta.';
    end if;

    v_descuento := case
      when v_codigo.tipo = 'porcentaje' then round(p_subtotal * v_codigo.valor / 100.0)::integer
      else least(v_codigo.valor, p_subtotal)
    end;

    if v_codigo.tope_maximo is not null then
      v_descuento := least(v_descuento, v_codigo.tope_maximo);
    end if;

    update codigos_descuento set usos_actuales = usos_actuales + 1 where id = v_codigo.id;
  end if;

  v_total := greatest(0, p_subtotal - v_descuento) + v_cot.precio;

  insert into pedidos (
    cliente_id, estado, total, direccion, comuna, region_code, calle, numero, depto,
    destinatario_nombre, destinatario_telefono, destinatario_email,
    proveedor_envio, courier, servicio_envio, costo_envio, cotizacion_envio_id,
    codigo_descuento, descuento_aplicado
  ) values (
    auth.uid(), 'pendiente_pago', v_total, p_direccion, p_comuna, p_region_code, p_calle, p_numero, p_depto,
    p_destinatario_nombre, p_destinatario_telefono, p_destinatario_email,
    v_cot.proveedor, v_cot.courier, v_cot.servicio, v_cot.precio, v_cot.id,
    case when v_descuento > 0 then v_codigo_normalizado else null end, v_descuento
  )
  returning id into v_pedido_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;
    v_precio_unitario := (v_item ->> 'precioUnitario')::integer;

    update variantes
    set stock = stock - v_cantidad
    where id = v_variante_id and stock >= v_cantidad;

    if not found then
      select p.nombre, va.talla into v_nombre_producto, v_talla
      from variantes va join productos p on p.id = va.producto_id
      where va.id = v_variante_id;

      raise exception 'Sin stock suficiente de % (talla %).',
        coalesce(v_nombre_producto, 'producto'), coalesce(v_talla, '-');
    end if;

    insert into pedido_items (pedido_id, variante_id, cantidad, precio_unitario)
    values (v_pedido_id, v_variante_id, v_cantidad, v_precio_unitario);
  end loop;

  return v_pedido_id;
end;
$$;

revoke execute on function public.crear_pedido_pendiente(
  integer, uuid, text, text, text, text, text, text, text, text, text, jsonb, text
) from public;

grant execute on function public.crear_pedido_pendiente(
  integer, uuid, text, text, text, text, text, text, text, text, text, jsonb, text
) to authenticated;

-- ============================================
-- PRECIOS DEL PEDIDO CALCULADOS EN LA BASE
-- ============================================
-- Arreglo de seguridad: hasta ahora crear_pedido_pendiente recibía el
-- subtotal (p_subtotal) y el precio de cada item (precioUnitario)
-- desde el navegador y los guardaba tal cual. Como la función está
-- concedida a "authenticated", cualquier usuario logueado podía
-- llamarla con precios inventados, y /api/getnet cobraba ese total.
--
-- En esta versión:
--   * El precio unitario de cada item sale de productos.precio, o de
--     productos.precio_oferta si la oferta está vigente (misma regla
--     que ofertaVigente() en src/lib/productos.ts). Se ignora
--     cualquier "precioUnitario" que venga en p_items.
--   * El subtotal se calcula sumando esos precios por la cantidad.
--   * p_subtotal_esperado es el subtotal que el checkout le mostró al
--     cliente: si no coincide con el calculado (por ejemplo, terminó
--     una oferta; el carrito guarda los precios en localStorage) se
--     rechaza el pedido para no cobrar un monto distinto al que vio.
--   * Se valida que la cantidad sea un entero mayor que 0 (una
--     cantidad negativa sumaba stock y restaba del total), que la
--     variante exista y que el producto esté activo.
--   * El costo de envío sigue saliendo de cotizaciones_envio (ver la
--     versión anterior, sección Envia.com).
drop function if exists public.crear_pedido_pendiente(
  integer, uuid, text, text, text, text, text, text, text, text, text, jsonb, text
);

create function public.crear_pedido_pendiente(
  p_subtotal_esperado integer,
  p_cotizacion_envio_id uuid,
  p_direccion text,
  p_region_code text,
  p_comuna text,
  p_calle text,
  p_numero text,
  p_depto text,
  p_destinatario_nombre text,
  p_destinatario_telefono text,
  p_destinatario_email text,
  p_items jsonb,
  p_codigo_descuento text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido_id uuid;
  v_item jsonb;
  v_variante_id uuid;
  v_cantidad integer;
  v_precio_unitario integer;
  v_nombre_producto text;
  v_talla text;
  v_activo boolean;
  v_codigo record;
  v_hay_oferta boolean := false;
  v_descuento integer := 0;
  v_codigo_normalizado text;
  v_subtotal integer := 0;
  v_total integer;
  v_cot record;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para comprar.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Tu carrito está vacío.';
  end if;

  -- Primera pasada: validar cada item y calcular el subtotal con los
  -- precios guardados en la base (nunca con los del navegador).
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item -> 'cantidad') <> 'number'
       or (v_item ->> 'cantidad')::numeric <> trunc((v_item ->> 'cantidad')::numeric)
       or (v_item ->> 'cantidad')::numeric < 1
       or (v_item ->> 'cantidad')::numeric > 100 then
      raise exception 'Cantidad inválida en el carrito.';
    end if;

    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;

    select
      case
        when p.precio_oferta is not null
             and (p.oferta_hasta is null or p.oferta_hasta > now())
          then p.precio_oferta
        else p.precio
      end,
      coalesce(p.activo, false),
      p.nombre
    into v_precio_unitario, v_activo, v_nombre_producto
    from variantes va
    join productos p on p.id = va.producto_id
    where va.id = v_variante_id;

    if not found then
      raise exception 'Un producto de tu carrito ya no existe. Quítalo y vuelve a intentarlo.';
    end if;

    if not v_activo then
      raise exception '% ya no está disponible. Quítalo del carrito y vuelve a intentarlo.', v_nombre_producto;
    end if;

    v_subtotal := v_subtotal + v_precio_unitario * v_cantidad;
  end loop;

  if p_subtotal_esperado is distinct from v_subtotal then
    raise exception 'El precio de algún producto cambió desde que lo agregaste al carrito. Quítalo y vuelve a agregarlo para ver el precio actual.';
  end if;

  -- El costo de envío sale de una cotización hecha en el servidor
  -- (/api/envios/cotizar), nunca de un monto enviado por el navegador.
  select * into v_cot
  from cotizaciones_envio
  where id = p_cotizacion_envio_id
    and usuario_id = auth.uid()
    and usada = false
    and expira_en > now()
  for update;

  if not found then
    raise exception 'La cotización de envío venció. Vuelve a elegir el envío.';
  end if;

  if v_cot.region_code <> p_region_code or v_cot.comuna <> p_comuna then
    raise exception 'La cotización de envío no corresponde a la dirección indicada.';
  end if;

  update cotizaciones_envio set usada = true where id = v_cot.id;

  select exists (
    select 1
    from jsonb_array_elements(p_items) it
    join variantes va on va.id = (it ->> 'varianteId')::uuid
    join productos p on p.id = va.producto_id
    where p.precio_oferta is not null
      and (p.oferta_hasta is null or p.oferta_hasta > now())
  ) into v_hay_oferta;

  if p_codigo_descuento is not null and trim(p_codigo_descuento) <> '' then
    v_codigo_normalizado := upper(trim(p_codigo_descuento));

    select * into v_codigo
    from codigos_descuento
    where codigo = v_codigo_normalizado
      and activo = true
    for update;

    if not found then
      raise exception 'El código de descuento no existe o ya no está activo.';
    end if;

    if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
      raise exception 'El código de descuento ya venció.';
    end if;

    if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
      raise exception 'El código de descuento alcanzó su límite de usos.';
    end if;

    if v_codigo.usuarios_maximos is not null
       and not exists (
         select 1 from pedidos
         where codigo_descuento = v_codigo.codigo and cliente_id = auth.uid() and estado <> 'fallido'
       )
       and (
         select count(distinct cliente_id) from pedidos
         where codigo_descuento = v_codigo.codigo and estado <> 'fallido'
       ) >= v_codigo.usuarios_maximos
    then
      raise exception 'Este código de descuento alcanzó el límite de clientes que pueden usarlo.';
    end if;

    if v_codigo.monto_minimo is not null and v_subtotal < v_codigo.monto_minimo then
      raise exception 'El código requiere una compra mínima de %.', v_codigo.monto_minimo;
    end if;

    if v_hay_oferta and not v_codigo.permite_con_oferta then
      raise exception 'Este código no se puede combinar con productos en oferta.';
    end if;

    v_descuento := case
      when v_codigo.tipo = 'porcentaje' then round(v_subtotal * v_codigo.valor / 100.0)::integer
      else least(v_codigo.valor, v_subtotal)
    end;

    if v_codigo.tope_maximo is not null then
      v_descuento := least(v_descuento, v_codigo.tope_maximo);
    end if;

    update codigos_descuento set usos_actuales = usos_actuales + 1 where id = v_codigo.id;
  end if;

  v_total := greatest(0, v_subtotal - v_descuento) + v_cot.precio;

  insert into pedidos (
    cliente_id, estado, total, direccion, comuna, region_code, calle, numero, depto,
    destinatario_nombre, destinatario_telefono, destinatario_email,
    proveedor_envio, courier, servicio_envio, costo_envio, cotizacion_envio_id,
    codigo_descuento, descuento_aplicado
  ) values (
    auth.uid(), 'pendiente_pago', v_total, p_direccion, p_comuna, p_region_code, p_calle, p_numero, p_depto,
    p_destinatario_nombre, p_destinatario_telefono, p_destinatario_email,
    v_cot.proveedor, v_cot.courier, v_cot.servicio, v_cot.precio, v_cot.id,
    case when v_descuento > 0 then v_codigo_normalizado else null end, v_descuento
  )
  returning id into v_pedido_id;

  -- Segunda pasada: reservar stock y guardar cada item con el precio
  -- de la base (el mismo que se usó para el subtotal: todo corre en la
  -- misma transacción).
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;

    select
      case
        when p.precio_oferta is not null
             and (p.oferta_hasta is null or p.oferta_hasta > now())
          then p.precio_oferta
        else p.precio
      end
    into v_precio_unitario
    from variantes va
    join productos p on p.id = va.producto_id
    where va.id = v_variante_id;

    update variantes
    set stock = stock - v_cantidad
    where id = v_variante_id and stock >= v_cantidad;

    if not found then
      select p.nombre, va.talla into v_nombre_producto, v_talla
      from variantes va join productos p on p.id = va.producto_id
      where va.id = v_variante_id;

      raise exception 'Sin stock suficiente de % (talla %).',
        coalesce(v_nombre_producto, 'producto'), coalesce(v_talla, '-');
    end if;

    insert into pedido_items (pedido_id, variante_id, cantidad, precio_unitario)
    values (v_pedido_id, v_variante_id, v_cantidad, v_precio_unitario);
  end loop;

  return v_pedido_id;
end;
$$;

revoke execute on function public.crear_pedido_pendiente(
  integer, uuid, text, text, text, text, text, text, text, text, text, jsonb, text
) from public;

grant execute on function public.crear_pedido_pendiente(
  integer, uuid, text, text, text, text, text, text, text, text, text, jsonb, text
) to authenticated;

-- ============================================
-- ENVÍOS SOLO CON CHILEXPRESS (VÍA ENVIA): DOMICILIO O RETIRO EN SUCURSAL
-- ============================================
-- Aerstame trabaja solo con Chilexpress a través de Envia.com:
--   * Los paquetes SALEN de una sucursal Chilexpress (drop-off): se
--     configura con ENVIO_ORIGEN_BRANCH_CODE, no toca la base.
--   * El cliente elige recibir en su casa ("domicilio") o retirar en
--     una sucursal Chilexpress ("sucursal").
-- Se eliminó la integración directa con la API de Chilexpress; las
-- columnas antiguas (comuna_code, servicio_type_code,
-- retiro_oficina_code, etiqueta_chilexpress) quedan solo para los
-- pedidos viejos.

-- La cotización guarda la modalidad y, si es retiro, la sucursal que
-- el servidor buscó en Envia (el navegador solo manda el código).
alter table cotizaciones_envio
  add column modalidad text not null default 'domicilio'
    check (modalidad in ('domicilio', 'sucursal')),
  add column sucursal_codigo text,
  add column sucursal_nombre text,
  add column sucursal_direccion text,
  add column sucursal_calle text,
  add column sucursal_numero text;

alter table pedidos
  add column modalidad_entrega text not null default 'domicilio'
    check (modalidad_entrega in ('domicilio', 'sucursal')),
  add column sucursal_destino_codigo text,
  add column sucursal_destino_nombre text,
  add column sucursal_destino_direccion text;

-- Nueva versión de crear_pedido_pendiente (misma firma que la de
-- "PRECIOS DEL PEDIDO CALCULADOS EN LA BASE"): copia la modalidad y la
-- sucursal desde la cotización. En retiro en sucursal p_direccion,
-- p_calle, p_numero y p_depto pueden venir null y se ignoran.
create or replace function public.crear_pedido_pendiente(
  p_subtotal_esperado integer,
  p_cotizacion_envio_id uuid,
  p_direccion text,
  p_region_code text,
  p_comuna text,
  p_calle text,
  p_numero text,
  p_depto text,
  p_destinatario_nombre text,
  p_destinatario_telefono text,
  p_destinatario_email text,
  p_items jsonb,
  p_codigo_descuento text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido_id uuid;
  v_item jsonb;
  v_variante_id uuid;
  v_cantidad integer;
  v_precio_unitario integer;
  v_nombre_producto text;
  v_talla text;
  v_activo boolean;
  v_codigo record;
  v_hay_oferta boolean := false;
  v_descuento integer := 0;
  v_codigo_normalizado text;
  v_subtotal integer := 0;
  v_total integer;
  v_cot record;
  v_direccion text;
  v_calle text;
  v_numero text;
  v_depto text;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para comprar.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Tu carrito está vacío.';
  end if;

  -- Primera pasada: validar cada item y calcular el subtotal con los
  -- precios guardados en la base (nunca con los del navegador).
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item -> 'cantidad') <> 'number'
       or (v_item ->> 'cantidad')::numeric <> trunc((v_item ->> 'cantidad')::numeric)
       or (v_item ->> 'cantidad')::numeric < 1
       or (v_item ->> 'cantidad')::numeric > 100 then
      raise exception 'Cantidad inválida en el carrito.';
    end if;

    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;

    select
      case
        when p.precio_oferta is not null
             and (p.oferta_hasta is null or p.oferta_hasta > now())
          then p.precio_oferta
        else p.precio
      end,
      coalesce(p.activo, false),
      p.nombre
    into v_precio_unitario, v_activo, v_nombre_producto
    from variantes va
    join productos p on p.id = va.producto_id
    where va.id = v_variante_id;

    if not found then
      raise exception 'Un producto de tu carrito ya no existe. Quítalo y vuelve a intentarlo.';
    end if;

    if not v_activo then
      raise exception '% ya no está disponible. Quítalo del carrito y vuelve a intentarlo.', v_nombre_producto;
    end if;

    v_subtotal := v_subtotal + v_precio_unitario * v_cantidad;
  end loop;

  if p_subtotal_esperado is distinct from v_subtotal then
    raise exception 'El precio de algún producto cambió desde que lo agregaste al carrito. Quítalo y vuelve a agregarlo para ver el precio actual.';
  end if;

  -- El costo de envío sale de una cotización hecha en el servidor
  -- (/api/envios/cotizar), nunca de un monto enviado por el navegador.
  select * into v_cot
  from cotizaciones_envio
  where id = p_cotizacion_envio_id
    and usuario_id = auth.uid()
    and usada = false
    and expira_en > now()
  for update;

  if not found then
    raise exception 'La cotización de envío venció. Vuelve a elegir el envío.';
  end if;

  if v_cot.region_code <> p_region_code or v_cot.comuna <> p_comuna then
    raise exception 'La cotización de envío no corresponde a la dirección indicada.';
  end if;

  update cotizaciones_envio set usada = true where id = v_cot.id;

  -- Domicilio: la dirección es la que escribió el cliente. Sucursal: la
  -- dirección es la de la sucursal guardada en la cotización (la buscó
  -- el servidor en Envia), se ignora lo que mande el navegador.
  if v_cot.modalidad = 'sucursal' then
    v_direccion := 'Retiro en sucursal Chilexpress: ' || coalesce(v_cot.sucursal_nombre, v_cot.sucursal_codigo)
      || coalesce(' (' || v_cot.sucursal_direccion || ')', '');
    v_calle := v_cot.sucursal_calle;
    v_numero := v_cot.sucursal_numero;
    v_depto := null;
  else
    if coalesce(trim(p_calle), '') = '' or coalesce(trim(p_numero), '') = '' then
      raise exception 'Completa la calle y el número para el despacho a domicilio.';
    end if;
    v_direccion := coalesce(nullif(trim(p_direccion), ''), trim(p_calle) || ' ' || trim(p_numero));
    v_calle := p_calle;
    v_numero := p_numero;
    v_depto := p_depto;
  end if;

  select exists (
    select 1
    from jsonb_array_elements(p_items) it
    join variantes va on va.id = (it ->> 'varianteId')::uuid
    join productos p on p.id = va.producto_id
    where p.precio_oferta is not null
      and (p.oferta_hasta is null or p.oferta_hasta > now())
  ) into v_hay_oferta;

  if p_codigo_descuento is not null and trim(p_codigo_descuento) <> '' then
    v_codigo_normalizado := upper(trim(p_codigo_descuento));

    select * into v_codigo
    from codigos_descuento
    where codigo = v_codigo_normalizado
      and activo = true
    for update;

    if not found then
      raise exception 'El código de descuento no existe o ya no está activo.';
    end if;

    if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
      raise exception 'El código de descuento ya venció.';
    end if;

    if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
      raise exception 'El código de descuento alcanzó su límite de usos.';
    end if;

    if v_codigo.usuarios_maximos is not null
       and not exists (
         select 1 from pedidos
         where codigo_descuento = v_codigo.codigo and cliente_id = auth.uid() and estado <> 'fallido'
       )
       and (
         select count(distinct cliente_id) from pedidos
         where codigo_descuento = v_codigo.codigo and estado <> 'fallido'
       ) >= v_codigo.usuarios_maximos
    then
      raise exception 'Este código de descuento alcanzó el límite de clientes que pueden usarlo.';
    end if;

    if v_codigo.monto_minimo is not null and v_subtotal < v_codigo.monto_minimo then
      raise exception 'El código requiere una compra mínima de %.', v_codigo.monto_minimo;
    end if;

    if v_hay_oferta and not v_codigo.permite_con_oferta then
      raise exception 'Este código no se puede combinar con productos en oferta.';
    end if;

    v_descuento := case
      when v_codigo.tipo = 'porcentaje' then round(v_subtotal * v_codigo.valor / 100.0)::integer
      else least(v_codigo.valor, v_subtotal)
    end;

    if v_codigo.tope_maximo is not null then
      v_descuento := least(v_descuento, v_codigo.tope_maximo);
    end if;

    update codigos_descuento set usos_actuales = usos_actuales + 1 where id = v_codigo.id;
  end if;

  v_total := greatest(0, v_subtotal - v_descuento) + v_cot.precio;

  insert into pedidos (
    cliente_id, estado, total, direccion, comuna, region_code, calle, numero, depto,
    destinatario_nombre, destinatario_telefono, destinatario_email,
    proveedor_envio, courier, servicio_envio, costo_envio, cotizacion_envio_id,
    modalidad_entrega, sucursal_destino_codigo, sucursal_destino_nombre, sucursal_destino_direccion,
    codigo_descuento, descuento_aplicado
  ) values (
    auth.uid(), 'pendiente_pago', v_total, v_direccion, p_comuna, p_region_code, v_calle, v_numero, v_depto,
    p_destinatario_nombre, p_destinatario_telefono, p_destinatario_email,
    v_cot.proveedor, v_cot.courier, v_cot.servicio, v_cot.precio, v_cot.id,
    v_cot.modalidad, v_cot.sucursal_codigo, v_cot.sucursal_nombre, v_cot.sucursal_direccion,
    case when v_descuento > 0 then v_codigo_normalizado else null end, v_descuento
  )
  returning id into v_pedido_id;

  -- Segunda pasada: reservar stock y guardar cada item con el precio
  -- de la base (el mismo que se usó para el subtotal: todo corre en la
  -- misma transacción).
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;

    select
      case
        when p.precio_oferta is not null
             and (p.oferta_hasta is null or p.oferta_hasta > now())
          then p.precio_oferta
        else p.precio
      end
    into v_precio_unitario
    from variantes va
    join productos p on p.id = va.producto_id
    where va.id = v_variante_id;

    update variantes
    set stock = stock - v_cantidad
    where id = v_variante_id and stock >= v_cantidad;

    if not found then
      select p.nombre, va.talla into v_nombre_producto, v_talla
      from variantes va join productos p on p.id = va.producto_id
      where va.id = v_variante_id;

      raise exception 'Sin stock suficiente de % (talla %).',
        coalesce(v_nombre_producto, 'producto'), coalesce(v_talla, '-');
    end if;

    insert into pedido_items (pedido_id, variante_id, cantidad, precio_unitario)
    values (v_pedido_id, v_variante_id, v_cantidad, v_precio_unitario);
  end loop;

  return v_pedido_id;
end;
$$;

revoke execute on function public.crear_pedido_pendiente(
  integer, uuid, text, text, text, text, text, text, text, text, text, jsonb, text
) from public;

grant execute on function public.crear_pedido_pendiente(
  integer, uuid, text, text, text, text, text, text, text, text, text, jsonb, text
) to authenticated;

-- ============================================
-- SUCURSALES CHILEXPRESS PARA RETIRO (LISTA PROPIA)
-- ============================================
-- Soporte de Envia confirmó (18-12-2026) que para Chilexpress:
--   * No tiene listado de sucursales en su sistema (por eso
--     /branches/chilexpress/CL venía vacío).
--   * La entrega en sucursal se hace poniendo la DIRECCIÓN y el NOMBRE
--     de la sucursal como destino de la guía (no hay branchCode).
--   * El despacho desde sucursal no necesita nada especial: se genera
--     la guía y se deja el paquete en cualquier sucursal Chilexpress.
--     Las devoluciones vuelven a la dirección de origen de la guía.
-- Por eso las sucursales donde el cliente puede retirar se guardan en
-- esta tabla, que mantiene Aerstame. La comuna debe escribirse igual
-- que en la lista del checkout (src/lib/shipping/comunas.ts) y
-- region_code es el código de 2 letras (RM, VS, BI...).
-- En cotizaciones_envio.sucursal_codigo y pedidos.sucursal_destino_codigo
-- se guarda el id (uuid) de la fila elegida.
create table sucursales_chilexpress (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  calle text not null,
  numero text not null default '',
  comuna text not null,
  region_code text not null,
  referencia text,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

create index sucursales_chilexpress_comuna_idx on sucursales_chilexpress (region_code, comuna);

alter table sucursales_chilexpress enable row level security;

-- Cualquiera (también sin sesión) ve las sucursales activas: es la
-- lista que se muestra en el checkout.
create policy "Cualquiera ve sucursales activas"
  on sucursales_chilexpress for select
  using (activa = true);

create policy "Admins ven todas las sucursales"
  on sucursales_chilexpress for select
  using (public.is_admin());

create policy "Admins crean sucursales"
  on sucursales_chilexpress for insert
  with check (public.is_admin());

create policy "Admins editan sucursales"
  on sucursales_chilexpress for update
  using (public.is_admin());

create policy "Admins eliminan sucursales"
  on sucursales_chilexpress for delete
  using (public.is_admin());

-- Ejemplo para cargar sucursales desde el SQL Editor (datos reales del
-- buscador de sucursales de Chilexpress):
-- insert into sucursales_chilexpress (nombre, calle, numero, comuna, region_code) values
--   ('Chilexpress Providencia', 'Av. Providencia', '1234', 'Providencia', 'RM');

-- ============================================================
-- SEGURIDAD: los clientes no pueden crear pedidos directamente
-- ============================================================
-- Las políticas "Clientes crean sus propios pedidos" e "Items
-- creables si el pedido es propio" vienen de la primera versión y
-- nunca se borraron. Con ellas, un cliente con sesión podía insertar
-- un pedido directo por la API de Supabase (sin pasar por
-- crear_pedido_pendiente ni por Getnet), con el total que quisiera y
-- con estado 'pagado' (el valor por defecto de la columna): el pedido
-- aparecía en el panel como pagado. La tienda nunca inserta pedidos
-- así -- siempre usa crear_pedido_pendiente(), que es security
-- definer y no necesita estas políticas --, así que se eliminan.
drop policy if exists "Clientes crean sus propios pedidos" on pedidos;
drop policy if exists "Items creables si el pedido es propio" on pedido_items;
revoke insert on pedidos from anon, authenticated;
revoke insert on pedido_items from anon, authenticated;

-- Un pedido nuevo nunca debería nacer pagado: solo
-- confirmar_pago_pedido() lo marca así después de consultar a Getnet.
alter table pedidos alter column estado set default 'pendiente_pago';

-- ============================================================
-- SEGURIDAD: permisos de funciones (2026-12-20)
-- ============================================================
-- En Supabase, toda función nueva queda ejecutable por anon y
-- authenticated (lo dan los "default privileges" del esquema public),
-- así que "revoke ... from public" NO alcanza: hay que quitárselo a
-- esos roles por nombre.
--
-- Hallazgo: confirmar_pago_pedido y fallar_pedido_pendiente se podían
-- llamar desde el navegador. Un cliente con sesión podía crear un
-- pedido, leer su total y marcarlo "pagado" sin pagar; o marcar como
-- fallido un pedido y devolver stock. Solo el servidor (service_role)
-- debe poder llamarlas.
revoke execute on function public.confirmar_pago_pedido(uuid, text, integer) from anon, authenticated;
revoke execute on function public.fallar_pedido_pendiente(uuid) from anon, authenticated;

-- crear_pedido() es código muerto (marcaba pedidos como pagados): se
-- le quita también a anon.
revoke execute on function public.crear_pedido(
  integer, integer, text, text, text, text, text, text, text, text, text, integer, integer, text, jsonb, text
) from anon, authenticated;

-- Crear pedidos y validar códigos de descuento requiere sesión: así no
-- se pueden probar códigos al azar sin cuenta.
revoke execute on function public.crear_pedido_pendiente(
  integer, uuid, text, text, text, text, text, text, text, text, text, jsonb, text
) from anon;
revoke execute on function public.validar_codigo_descuento(text, integer, boolean) from anon;

-- Por si quedó la versión antigua de una función con otra firma:
-- lista todas las funciones del esquema public que anon todavía puede
-- ejecutar (debería quedar solo is_admin, que devuelve false sin sesión).
-- select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
-- where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute');


-- ============================================================
-- SEGURIDAD: topes contra abuso (2026-12-20)
-- ============================================================
-- 1) Perfiles: nombre y teléfono con largo máximo. Se copian desde la
--    metadata del registro (handle_new_user) o los edita el cliente;
--    sin tope, alguien podía guardar megas de texto. "not valid" =
--    aplica a filas nuevas o editadas, no revisa las que ya existen.
alter table perfiles
  add constraint perfiles_nombre_largo check (char_length(nombre) <= 120) not valid,
  add constraint perfiles_telefono_largo check (char_length(telefono) <= 30) not valid;

-- 2) Intentos fallidos de códigos de descuento, para que nadie pueda
--    probar códigos al azar sin límite. Solo lo usa la función de abajo.
create table intentos_codigo (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  creado_en timestamptz not null default now()
);
create index intentos_codigo_usuario_idx on intentos_codigo (usuario_id, creado_en);
alter table intentos_codigo enable row level security;
-- Sin políticas: nadie la lee ni escribe desde el navegador.

create or replace function public.validar_codigo_descuento(
  p_codigo text,
  p_subtotal integer,
  p_tiene_oferta boolean
)
returns table(valido boolean, descuento integer, mensaje text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_codigo record;
  v_descuento integer;
begin
  if auth.uid() is null then
    return query select false, 0, 'Inicia sesión para usar un código de descuento.';
    return;
  end if;

  if char_length(coalesce(p_codigo, '')) > 30 then
    return query select false, 0, 'El código no existe o ya no está activo.';
    return;
  end if;

  -- Máximo 10 códigos inválidos cada 15 minutos por cuenta.
  if (
    select count(*) from intentos_codigo
    where usuario_id = auth.uid() and creado_en > now() - interval '15 minutes'
  ) >= 10 then
    return query select false, 0, 'Demasiados intentos. Espera unos minutos y vuelve a intentar.';
    return;
  end if;

  select * into v_codigo
  from codigos_descuento
  where codigo = upper(trim(p_codigo))
    and activo = true;

  if not found then
    insert into intentos_codigo (usuario_id) values (auth.uid());
    delete from intentos_codigo where creado_en < now() - interval '1 day';
    return query select false, 0, 'El código no existe o ya no está activo.';
    return;
  end if;

  if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
    return query select false, 0, 'El código ya venció.';
    return;
  end if;

  if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
    return query select false, 0, 'El código alcanzó su límite de usos.';
    return;
  end if;

  if v_codigo.usuarios_maximos is not null
     and not exists (
       select 1 from pedidos
       where codigo_descuento = v_codigo.codigo and cliente_id = auth.uid()
     )
     and (
       select count(distinct cliente_id) from pedidos where codigo_descuento = v_codigo.codigo
     ) >= v_codigo.usuarios_maximos
  then
    return query select false, 0, 'Este código ya alcanzó el límite de clientes que pueden usarlo.';
    return;
  end if;

  if v_codigo.monto_minimo is not null and p_subtotal < v_codigo.monto_minimo then
    return query select false, 0, format('Este código requiere una compra mínima de $%s.', v_codigo.monto_minimo);
    return;
  end if;

  if p_tiene_oferta and not v_codigo.permite_con_oferta then
    return query select false, 0, 'Este código no se puede combinar con productos en oferta.';
    return;
  end if;

  v_descuento := case
    when v_codigo.tipo = 'porcentaje' then round(p_subtotal * v_codigo.valor / 100.0)::integer
    else least(v_codigo.valor, p_subtotal)
  end;

  if v_codigo.tope_maximo is not null then
    v_descuento := least(v_descuento, v_codigo.tope_maximo);
  end if;

  return query select true, v_descuento, 'Código aplicado.';
end;
$$;

revoke execute on function public.validar_codigo_descuento(text, integer, boolean) from public, anon;
grant execute on function public.validar_codigo_descuento(text, integer, boolean) to authenticated;

-- 3) crear_pedido_pendiente: misma lógica que antes, más topes: máximo
--    30 productos distintos y 20 unidades por producto (igual que
--    /api/envios/cotizar), largo máximo de cada texto y máximo 3
--    pedidos pendientes de pago por cliente.
create or replace function public.crear_pedido_pendiente(
  p_subtotal_esperado integer,
  p_cotizacion_envio_id uuid,
  p_direccion text,
  p_region_code text,
  p_comuna text,
  p_calle text,
  p_numero text,
  p_depto text,
  p_destinatario_nombre text,
  p_destinatario_telefono text,
  p_destinatario_email text,
  p_items jsonb,
  p_codigo_descuento text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido_id uuid;
  v_item jsonb;
  v_variante_id uuid;
  v_cantidad integer;
  v_precio_unitario integer;
  v_nombre_producto text;
  v_talla text;
  v_activo boolean;
  v_codigo record;
  v_hay_oferta boolean := false;
  v_descuento integer := 0;
  v_codigo_normalizado text;
  v_subtotal integer := 0;
  v_total integer;
  v_cot record;
  v_direccion text;
  v_calle text;
  v_numero text;
  v_depto text;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para comprar.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Tu carrito está vacío.';
  end if;

  -- Topes contra abuso (ver "SEGURIDAD: topes contra abuso"): carritos
  -- gigantes, textos enormes y pedidos pendientes acumulados.
  if jsonb_array_length(p_items) > 30 then
    raise exception 'Tu carrito tiene demasiados productos distintos (máximo 30).';
  end if;

  if char_length(coalesce(p_direccion, '')) > 200
     or char_length(coalesce(p_region_code, '')) > 5
     or char_length(coalesce(p_comuna, '')) > 60
     or char_length(coalesce(p_calle, '')) > 100
     or char_length(coalesce(p_numero, '')) > 10
     or char_length(coalesce(p_depto, '')) > 50
     or char_length(coalesce(p_destinatario_nombre, '')) > 130
     or char_length(coalesce(p_destinatario_telefono, '')) > 30
     or char_length(coalesce(p_destinatario_email, '')) > 254
     or char_length(coalesce(p_codigo_descuento, '')) > 30 then
    raise exception 'Algún dato del pedido es demasiado largo.';
  end if;

  -- Cada pedido pendiente reserva stock hasta que se paga o se limpia
  -- (unos 60 minutos). Sin este tope, una cuenta podría crear pedidos
  -- sin pagar en bucle y dejar todos los productos "agotados".
  if (
    select count(*) from pedidos
    where cliente_id = auth.uid() and estado = 'pendiente_pago'
  ) >= 3 then
    raise exception 'Tienes pedidos pendientes de pago. Termina de pagarlos o espera unos minutos antes de crear otro.';
  end if;

  -- Primera pasada: validar cada item y calcular el subtotal con los
  -- precios guardados en la base (nunca con los del navegador).
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item -> 'cantidad') <> 'number'
       or (v_item ->> 'cantidad')::numeric <> trunc((v_item ->> 'cantidad')::numeric)
       or (v_item ->> 'cantidad')::numeric < 1
       or (v_item ->> 'cantidad')::numeric > 20 then
      raise exception 'Cantidad inválida en el carrito.';
    end if;

    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;

    select
      case
        when p.precio_oferta is not null
             and (p.oferta_hasta is null or p.oferta_hasta > now())
          then p.precio_oferta
        else p.precio
      end,
      coalesce(p.activo, false),
      p.nombre
    into v_precio_unitario, v_activo, v_nombre_producto
    from variantes va
    join productos p on p.id = va.producto_id
    where va.id = v_variante_id;

    if not found then
      raise exception 'Un producto de tu carrito ya no existe. Quítalo y vuelve a intentarlo.';
    end if;

    if not v_activo then
      raise exception '% ya no está disponible. Quítalo del carrito y vuelve a intentarlo.', v_nombre_producto;
    end if;

    v_subtotal := v_subtotal + v_precio_unitario * v_cantidad;
  end loop;

  if p_subtotal_esperado is distinct from v_subtotal then
    raise exception 'El precio de algún producto cambió desde que lo agregaste al carrito. Quítalo y vuelve a agregarlo para ver el precio actual.';
  end if;

  -- El costo de envío sale de una cotización hecha en el servidor
  -- (/api/envios/cotizar), nunca de un monto enviado por el navegador.
  select * into v_cot
  from cotizaciones_envio
  where id = p_cotizacion_envio_id
    and usuario_id = auth.uid()
    and usada = false
    and expira_en > now()
  for update;

  if not found then
    raise exception 'La cotización de envío venció. Vuelve a elegir el envío.';
  end if;

  if v_cot.region_code <> p_region_code or v_cot.comuna <> p_comuna then
    raise exception 'La cotización de envío no corresponde a la dirección indicada.';
  end if;

  update cotizaciones_envio set usada = true where id = v_cot.id;

  -- Domicilio: la dirección es la que escribió el cliente. Sucursal: la
  -- dirección es la de la sucursal guardada en la cotización (la buscó
  -- el servidor en Envia), se ignora lo que mande el navegador.
  if v_cot.modalidad = 'sucursal' then
    v_direccion := 'Retiro en sucursal Chilexpress: ' || coalesce(v_cot.sucursal_nombre, v_cot.sucursal_codigo)
      || coalesce(' (' || v_cot.sucursal_direccion || ')', '');
    v_calle := v_cot.sucursal_calle;
    v_numero := v_cot.sucursal_numero;
    v_depto := null;
  else
    if coalesce(trim(p_calle), '') = '' or coalesce(trim(p_numero), '') = '' then
      raise exception 'Completa la calle y el número para el despacho a domicilio.';
    end if;
    v_direccion := coalesce(nullif(trim(p_direccion), ''), trim(p_calle) || ' ' || trim(p_numero));
    v_calle := p_calle;
    v_numero := p_numero;
    v_depto := p_depto;
  end if;

  select exists (
    select 1
    from jsonb_array_elements(p_items) it
    join variantes va on va.id = (it ->> 'varianteId')::uuid
    join productos p on p.id = va.producto_id
    where p.precio_oferta is not null
      and (p.oferta_hasta is null or p.oferta_hasta > now())
  ) into v_hay_oferta;

  if p_codigo_descuento is not null and trim(p_codigo_descuento) <> '' then
    v_codigo_normalizado := upper(trim(p_codigo_descuento));

    select * into v_codigo
    from codigos_descuento
    where codigo = v_codigo_normalizado
      and activo = true
    for update;

    if not found then
      raise exception 'El código de descuento no existe o ya no está activo.';
    end if;

    if v_codigo.vigente_hasta is not null and v_codigo.vigente_hasta < now() then
      raise exception 'El código de descuento ya venció.';
    end if;

    if v_codigo.usos_maximos is not null and v_codigo.usos_actuales >= v_codigo.usos_maximos then
      raise exception 'El código de descuento alcanzó su límite de usos.';
    end if;

    if v_codigo.usuarios_maximos is not null
       and not exists (
         select 1 from pedidos
         where codigo_descuento = v_codigo.codigo and cliente_id = auth.uid() and estado <> 'fallido'
       )
       and (
         select count(distinct cliente_id) from pedidos
         where codigo_descuento = v_codigo.codigo and estado <> 'fallido'
       ) >= v_codigo.usuarios_maximos
    then
      raise exception 'Este código de descuento alcanzó el límite de clientes que pueden usarlo.';
    end if;

    if v_codigo.monto_minimo is not null and v_subtotal < v_codigo.monto_minimo then
      raise exception 'El código requiere una compra mínima de %.', v_codigo.monto_minimo;
    end if;

    if v_hay_oferta and not v_codigo.permite_con_oferta then
      raise exception 'Este código no se puede combinar con productos en oferta.';
    end if;

    v_descuento := case
      when v_codigo.tipo = 'porcentaje' then round(v_subtotal * v_codigo.valor / 100.0)::integer
      else least(v_codigo.valor, v_subtotal)
    end;

    if v_codigo.tope_maximo is not null then
      v_descuento := least(v_descuento, v_codigo.tope_maximo);
    end if;

    update codigos_descuento set usos_actuales = usos_actuales + 1 where id = v_codigo.id;
  end if;

  v_total := greatest(0, v_subtotal - v_descuento) + v_cot.precio;

  insert into pedidos (
    cliente_id, estado, total, direccion, comuna, region_code, calle, numero, depto,
    destinatario_nombre, destinatario_telefono, destinatario_email,
    proveedor_envio, courier, servicio_envio, costo_envio, cotizacion_envio_id,
    modalidad_entrega, sucursal_destino_codigo, sucursal_destino_nombre, sucursal_destino_direccion,
    codigo_descuento, descuento_aplicado
  ) values (
    auth.uid(), 'pendiente_pago', v_total, v_direccion, p_comuna, p_region_code, v_calle, v_numero, v_depto,
    p_destinatario_nombre, p_destinatario_telefono, p_destinatario_email,
    v_cot.proveedor, v_cot.courier, v_cot.servicio, v_cot.precio, v_cot.id,
    v_cot.modalidad, v_cot.sucursal_codigo, v_cot.sucursal_nombre, v_cot.sucursal_direccion,
    case when v_descuento > 0 then v_codigo_normalizado else null end, v_descuento
  )
  returning id into v_pedido_id;

  -- Segunda pasada: reservar stock y guardar cada item con el precio
  -- de la base (el mismo que se usó para el subtotal: todo corre en la
  -- misma transacción).
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_variante_id := (v_item ->> 'varianteId')::uuid;
    v_cantidad := (v_item ->> 'cantidad')::integer;

    select
      case
        when p.precio_oferta is not null
             and (p.oferta_hasta is null or p.oferta_hasta > now())
          then p.precio_oferta
        else p.precio
      end
    into v_precio_unitario
    from variantes va
    join productos p on p.id = va.producto_id
    where va.id = v_variante_id;

    update variantes
    set stock = stock - v_cantidad
    where id = v_variante_id and stock >= v_cantidad;

    if not found then
      select p.nombre, va.talla into v_nombre_producto, v_talla
      from variantes va join productos p on p.id = va.producto_id
      where va.id = v_variante_id;

      raise exception 'Sin stock suficiente de % (talla %).',
        coalesce(v_nombre_producto, 'producto'), coalesce(v_talla, '-');
    end if;

    insert into pedido_items (pedido_id, variante_id, cantidad, precio_unitario)
    values (v_pedido_id, v_variante_id, v_cantidad, v_precio_unitario);
  end loop;

  return v_pedido_id;
end;
$$;


revoke execute on function public.crear_pedido_pendiente(
  integer, uuid, text, text, text, text, text, text, text, text, text, jsonb, text
) from public, anon;
grant execute on function public.crear_pedido_pendiente(
  integer, uuid, text, text, text, text, text, text, text, text, text, jsonb, text
) to authenticated;
-- =====================================================================
-- HARDENING BACKEND (SOC 2 CC7.2 / ISO 27001 A.8.15 / ISO 27701)
-- 1) Registro de auditoría: quién cambió qué y cuándo en pedidos,
--    productos, variantes, códigos de descuento y perfiles (roles).
-- 2) Borrado automático de datos que ya no se necesitan.
-- =====================================================================

-- 1) REGISTRO DE AUDITORÍA
-- Solo los admins lo leen; nadie lo escribe desde el navegador (lo
-- llenan los triggers). Los datos personales (dirección, teléfono,
-- correo, nombre del cliente) NO se copian: solo se anota que cambiaron.
create table if not exists registro_auditoria (
  id bigint generated always as identity primary key,
  tabla text not null,
  registro_id text,
  accion text not null,            -- INSERT, UPDATE, DELETE
  usuario_id uuid,                 -- quién lo hizo; null = el sistema (Getnet, tareas automáticas)
  cambios jsonb,
  creado_en timestamptz not null default now()
);
create index if not exists registro_auditoria_tabla_idx on registro_auditoria (tabla, creado_en desc);
create index if not exists registro_auditoria_registro_idx on registro_auditoria (registro_id);

alter table registro_auditoria enable row level security;
drop policy if exists "Admins leen la auditoría" on registro_auditoria;
create policy "Admins leen la auditoría"
  on registro_auditoria for select
  using (public.is_admin());

-- Los argumentos del trigger son las columnas con datos personales de
-- esa tabla. Si algo falla al registrar, NO se bloquea el cambio
-- original (un pago o una compra nunca deben fallar por la auditoría).
create or replace function public.registrar_auditoria()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_antes jsonb;
  v_despues jsonb;
  v_cambios jsonb := '{}'::jsonb;
  v_clave text;
  v_ocultas text[] := coalesce(tg_argv, array[]::text[]);
begin
  begin
    if tg_op in ('UPDATE', 'DELETE') then v_antes := to_jsonb(old); end if;
    if tg_op in ('UPDATE', 'INSERT') then v_despues := to_jsonb(new); end if;

    if tg_op = 'UPDATE' then
      for v_clave in select jsonb_object_keys(v_despues) loop
        if (v_antes -> v_clave) is distinct from (v_despues -> v_clave) then
          v_cambios := v_cambios || jsonb_build_object(
            v_clave,
            case when v_clave = any (v_ocultas)
              then jsonb_build_object('cambio', true)
              else jsonb_build_object('antes', v_antes -> v_clave, 'despues', v_despues -> v_clave)
            end
          );
        end if;
      end loop;
      if v_cambios = '{}'::jsonb then
        return null;
      end if;
    else
      v_cambios := coalesce(v_despues, v_antes) - v_ocultas;
    end if;

    insert into registro_auditoria (tabla, registro_id, accion, usuario_id, cambios)
    values (tg_table_name, coalesce(v_despues, v_antes) ->> 'id', tg_op, auth.uid(), v_cambios);
  exception when others then
    raise warning 'registrar_auditoria (%): %', tg_table_name, sqlerrm;
  end;
  return null;
end;
$$;

revoke execute on function public.registrar_auditoria() from public, anon, authenticated;

drop trigger if exists auditoria_pedidos on pedidos;
create trigger auditoria_pedidos
  after update or delete on pedidos
  for each row execute function public.registrar_auditoria(
    'direccion', 'comuna', 'comuna_code', 'calle', 'numero', 'depto',
    'destinatario_nombre', 'destinatario_telefono', 'destinatario_email'
  );

drop trigger if exists auditoria_productos on productos;
create trigger auditoria_productos
  after insert or update or delete on productos
  for each row execute function public.registrar_auditoria();

drop trigger if exists auditoria_variantes on variantes;
create trigger auditoria_variantes
  after insert or update or delete on variantes
  for each row execute function public.registrar_auditoria();

drop trigger if exists auditoria_codigos_descuento on codigos_descuento;
create trigger auditoria_codigos_descuento
  after insert or update or delete on codigos_descuento
  for each row execute function public.registrar_auditoria();

drop trigger if exists auditoria_perfiles on perfiles;
create trigger auditoria_perfiles
  after update or delete on perfiles
  for each row execute function public.registrar_auditoria('nombre', 'telefono');

-- 2) BORRADO AUTOMÁTICO DE DATOS VENCIDOS
-- La llama la tarea programada limpiar-pedidos-pendientes (cada 15 min).
-- Plazos (ajustables cuando Aerstame defina su política de retención):
--   cotizaciones de envío vencidas hace más de 1 día y sin pedido,
--   intentos de login de más de 30 días,
--   intentos de códigos de más de 1 día,
--   registro de auditoría de más de 1 año.
create or replace function public.limpiar_datos_vencidos()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cotizaciones integer;
  v_logins integer;
  v_codigos integer;
  v_auditoria integer;
begin
  delete from cotizaciones_envio c
  where c.expira_en < now() - interval '1 day'
    and not exists (select 1 from pedidos p where p.cotizacion_envio_id = c.id);
  get diagnostics v_cotizaciones = row_count;

  delete from intentos_login where creado_en < now() - interval '30 days';
  get diagnostics v_logins = row_count;

  delete from intentos_codigo where creado_en < now() - interval '1 day';
  get diagnostics v_codigos = row_count;

  delete from registro_auditoria where creado_en < now() - interval '1 year';
  get diagnostics v_auditoria = row_count;

  return jsonb_build_object(
    'cotizaciones', v_cotizaciones,
    'intentos_login', v_logins,
    'intentos_codigo', v_codigos,
    'auditoria', v_auditoria
  );
end;
$$;

revoke execute on function public.limpiar_datos_vencidos() from public, anon, authenticated;
grant execute on function public.limpiar_datos_vencidos() to service_role;
