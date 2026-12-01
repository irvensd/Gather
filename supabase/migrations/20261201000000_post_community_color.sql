-- Post cards show the room's icon in the room's own color.

create or replace function public.post_json(p_id uuid, p_viewer uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  p public.posts%rowtype;
  author public.profiles%rowtype;
  community public.communities%rowtype;
  visible_body boolean;
begin
  select * into p from public.posts where id = p_id;
  if not found then return null; end if;
  select * into community from public.communities where id = p.community_id;
  select * into author from public.profiles where id = p.author_id;
  visible_body := p.status = 'published';
  return jsonb_build_object(
    'id', p.id,
    'communityId', community.id,
    'communitySlug', community.slug,
    'communityName', community.name,
    'communityIcon', community.icon,
    'communityColor', community.color,
    'authorId', case when author.id is not null and author.status <> 'deleted' then author.id else null end,
    'authorUsername', case when author.id is not null and author.status <> 'deleted' then author.username else null end,
    'authorDisplayName', case when author.id is not null and author.status <> 'deleted' then author.display_name else null end,
    'authorAvatarPath', case when author.id is not null and author.status <> 'deleted' then author.avatar_path else null end,
    'type', p.type,
    'title', p.title,
    'body', case when visible_body then p.body else '' end,
    'scriptureReferences', case when visible_body then p.scripture_references else '[]'::jsonb end,
    'imagePath', case when visible_body then p.image_path else null end,
    'status', p.status,
    'isLocked', p.is_locked,
    'score', coalesce((select sum(value) from public.post_votes v where v.post_id = p.id), 0),
    'upvotes', (select count(*) from public.post_votes v where v.post_id = p.id and v.value = 1),
    'downvotes', (select count(*) from public.post_votes v where v.post_id = p.id and v.value = -1),
    'commentCount', (select count(*) from public.comments c where c.post_id = p.id and c.status = 'published'),
    'userVote', coalesce((select value from public.post_votes v where v.post_id = p.id and v.user_id = p_viewer), 0),
    'saved', p_viewer is not null and exists (select 1 from public.saved_posts s where s.post_id = p.id and s.user_id = p_viewer),
    'prayedCount', (select count(*) from public.post_prayers pr where pr.post_id = p.id),
    'userPrayed', p_viewer is not null and exists (select 1 from public.post_prayers pr where pr.post_id = p.id and pr.user_id = p_viewer),
    'createdAt', p.created_at,
    'updatedAt', p.updated_at
  );
end;
$$;
