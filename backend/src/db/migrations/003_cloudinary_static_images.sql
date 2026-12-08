ALTER TABLE media_assets
  DROP CONSTRAINT media_assets_delivery_type_check,
  ADD CONSTRAINT media_assets_delivery_type_check
    CHECK (delivery_type IN ('authenticated', 'upload'));

ALTER TABLE media_assets
  DROP CONSTRAINT media_assets_scope_check,
  ADD CONSTRAINT media_assets_scope_check
    CHECK (scope IN ('wcm', 'member_profile', 'officer_profile', 'congregation', 'website_static'));
