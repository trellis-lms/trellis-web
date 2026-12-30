-- Run on the fresh database of `build.sh` only. The backend's `dev` profile seeds the sample accounts;
-- one of them becomes the teacher of the film, and both start without classes or notices.
insert into role_grant (user_id, role_id, scope_type, scope_id, granted_at, granted_by)
select filmed.id, g.role_id, g.scope_type, g.scope_id, now(), g.granted_by
from role_grant g
join users sample on sample.id = g.user_id and sample.email = 'teacher@example.test'
cross join users filmed
where filmed.email = 'emma@example.test'
on conflict do nothing;

delete from teaching_class_member
where student_id in (select id from users where email in ('emma@example.test', 'lucas@example.test'));

delete from inbox_item
where recipient_id in (select id from users where email in ('emma@example.test', 'lucas@example.test'));
