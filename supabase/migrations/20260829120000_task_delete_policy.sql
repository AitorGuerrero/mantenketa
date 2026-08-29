-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Copyright (C) 2026 Aitor Guerrero

-- Borrado de tareas (SYNC-015, TAR-013). Hasta ahora `tasks` no tenía política
-- de borrado, así que un delete del cliente no fallaba: simplemente no afectaba
-- a ninguna fila, y deshacer una instancia recurrente retiraba la sucesora solo
-- en el dispositivo donde se deshacía.
--
-- Alcance: el mismo que `tasks_update` — dueño o miembro del grupo. La sucesora
-- de una tarea recurrente hereda el dueño original, no a quien la completó, así
-- que restringirlo al dueño dejaría el caso de grupo sin resolver. Quien ya
-- puede modificar una tarea (y vaciarla) puede retirarla.
create policy tasks_delete on public.tasks
  for delete to authenticated
  using (
    owner_id = auth.uid()
    or (nucleus_id is not null and nucleus_id in (select public.my_nucleus_ids()))
  );
