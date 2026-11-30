"use strict";
/*
 * Configuración de la conexión con Supabase.
 * 1) En supabase.com abre tu proyecto > Project Settings > API.
 * 2) Copia "Project URL" y la clave pública "anon / publishable".
 * 3) Pégalas abajo. La clave anon es pública por diseño: la seguridad la dan
 *    las políticas RLS de supabase/schema.sql. NUNCA pongas aquí la clave service_role.
 *
 * Si los dos valores quedan vacíos, el sitio funciona en MODO DEMOSTRACIÓN
 * (datos de ejemplo guardados solo en la pestaña del navegador).
 */
const SUPABASE_CONFIG = {
  url: "",      // ej.: "https://abcdefghijkl.supabase.co"
  anonKey: ""   // ej.: "eyJhbGciOi..." o "sb_publishable_..."
};
