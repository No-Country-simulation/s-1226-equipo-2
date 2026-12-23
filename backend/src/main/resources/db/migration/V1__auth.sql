create table usuario (
    id            uuid primary key default gen_random_uuid(),
    email         varchar(255) not null unique,
    password_hash varchar(100) not null,
    rol           varchar(20) not null check (rol in ('admin', 'tecnico')),
    nombre        varchar(100) not null,
    telefono      varchar(30),
    activo        boolean not null default true
);

insert into usuario (id, email, password_hash, rol, nombre, telefono) values
    ('00000000-0000-0000-0000-000000000501', 'admin@fieldflow.demo',
     '$2a$10$QAkMn6285y4oL82ovFeGGeILtmmunz6KDnYSKjbJ2v0Nb5vO8WLAG',
     'admin', 'Diana Admin', '+57 300 000 0001'),
    ('00000000-0000-0000-0000-000000000502', 'carlos.tecnico@fieldflow.demo',
     '$2a$10$QAkMn6285y4oL82ovFeGGeILtmmunz6KDnYSKjbJ2v0Nb5vO8WLAG',
     'tecnico', 'Carlos Méndez', '+57 300 000 0002'),
    ('00000000-0000-0000-0000-000000000503', 'andrea.tecnico@fieldflow.demo',
     '$2a$10$QAkMn6285y4oL82ovFeGGeILtmmunz6KDnYSKjbJ2v0Nb5vO8WLAG',
     'tecnico', 'Andrea Ríos', '+57 300 000 0003');

create table spring_session (
    primary_id            char(36) not null,
    session_id            char(36) not null,
    creation_time         bigint not null,
    last_access_time      bigint not null,
    max_inactive_interval integer not null,
    expiry_time           bigint not null,
    principal_name        varchar(100),
    constraint spring_session_pk primary key (primary_id)
);

create unique index spring_session_ix1 on spring_session (session_id);
create index spring_session_ix2 on spring_session (expiry_time);
create index spring_session_ix3 on spring_session (principal_name);

create table spring_session_attributes (
    session_primary_id char(36) not null,
    attribute_name     varchar(200) not null,
    attribute_bytes    bytea not null,
    constraint spring_session_attributes_pk primary key (session_primary_id, attribute_name),
    constraint spring_session_attributes_fk foreign key (session_primary_id)
        references spring_session (primary_id) on delete cascade
);
