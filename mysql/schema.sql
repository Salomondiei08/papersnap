create table if not exists documents (
  id char(36) not null primary key,
  created_at timestamp not null default current_timestamp,
  filename varchar(255) not null,
  text_content longtext not null,
  summary_json json not null,
  share_slug varchar(64) not null unique,
  source_storage_path varchar(512) null,
  index documents_created_at_idx (created_at),
  index documents_share_slug_idx (share_slug)
);
