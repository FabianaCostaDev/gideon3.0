-- =========================================================
-- GIDEON — NUTRIÇÃO, MEMÓRIA E RESUMO SEMANAL (versão 2)
--
-- Só cria coisas novas. Não altera nem apaga as tabelas que
-- você já tem. Pode rodar de novo sem perder dados, inclusive
-- se você já rodou a primeira versão deste arquivo.
-- Cada pessoa vê e altera apenas as próprias linhas (RLS).
-- Se der erro em qualquer ponto, nada é gravado (begin/commit).
--
-- Os km continuam nas atividades do Gideon (GPS e esteira).
-- Aqui fica só o fechamento de cada semana, por grupo.
-- =========================================================

begin;

-- 1. Metas e perfil alimentar (uma linha por pessoa)
create table if not exists public.nutricao_metas (
  user_id       uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  meta_kcal     integer not null check (meta_kcal between 1200 and 6000),
  sexo          text check (sexo in ('feminino', 'masculino')),
  objetivo      text check (objetivo in ('perder', 'manter', 'ganhar')),
  peso_meta_kg  numeric(5,1) check (peso_meta_kg between 20 and 300),
  preferencias  text not null default '' check (length(preferencias) <= 1000),
  restricoes    text not null default '' check (length(restricoes) <= 1000),
  atualizado_em timestamptz not null default now()
);
-- Usados só para estimar o gasto do dia (opcionais)
alter table public.nutricao_metas
  add column if not exists altura_cm integer check (altura_cm between 100 and 230),
  add column if not exists ano_nascimento integer check (ano_nascimento between 1900 and 2100);

-- 2. Refeições (só entram depois que a pessoa confirma)
create table if not exists public.refeicoes (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data           date not null,
  horario        time,
  relato         text not null check (length(relato) between 1 and 1000),
  itens          jsonb not null default '[]'::jsonb check (jsonb_typeof(itens) = 'array'),
  kcal           integer not null check (kcal between 0 and 10000),
  proteinas_g    numeric(6,1) check (proteinas_g >= 0),
  carboidratos_g numeric(6,1) check (carboidratos_g >= 0),
  gorduras_g     numeric(6,1) check (gorduras_g >= 0),
  confianca      text check (confianca in ('alta', 'media', 'baixa')),
  observacoes    text not null default '',
  ajustada       boolean not null default false,
  criado_em      timestamptz not null default now()
);
create index if not exists refeicoes_user_data on public.refeicoes (user_id, data desc);

-- 3. Memória do Gideon (o que ele deve lembrar entre conversas)
create table if not exists public.memoria (
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo          text not null check (tipo in ('refeicao_recorrente', 'padrao', 'longo_prazo')),
  chave         text not null check (length(chave) between 1 and 120),
  conteudo      jsonb not null,
  atualizado_em timestamptz not null default now(),
  primary key (user_id, tipo, chave)
);

-- 4. Fechamento de cada semana (segunda a domingo)
create table if not exists public.resumos_semanais (
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  semana_inicio date not null check (extract(isodow from semana_inicio) = 1),
  meta_kcal     integer,
  dias          jsonb not null default '[]'::jsonb check (jsonb_typeof(dias) = 'array'),
  kcal_total    integer not null default 0 check (kcal_total >= 0),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, semana_inicio)
);
-- Km separados: corrida, caminhada, bike e outros (rua e esteira/aparelho)
alter table public.resumos_semanais
  add column if not exists km jsonb not null default '{}'::jsonb;

-- 5. Segurança: cada pessoa só acessa o que é dela
alter table public.nutricao_metas   enable row level security;
alter table public.refeicoes        enable row level security;
alter table public.memoria          enable row level security;
alter table public.resumos_semanais enable row level security;

drop policy if exists "so o dono" on public.nutricao_metas;
drop policy if exists "so o dono" on public.refeicoes;
drop policy if exists "so o dono" on public.memoria;
drop policy if exists "so o dono" on public.resumos_semanais;

create policy "so o dono" on public.nutricao_metas for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "so o dono" on public.refeicoes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "so o dono" on public.memoria for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "so o dono" on public.resumos_semanais for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.nutricao_metas, public.refeicoes, public.memoria, public.resumos_semanais
  from anon, authenticated;
grant select, insert, update, delete
  on public.nutricao_metas, public.refeicoes, public.memoria, public.resumos_semanais
  to authenticated;

commit;
