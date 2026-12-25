-- ============================================================================
-- Optional install script: only needed if you want to try OAuth sign-in (experimental)
-- Run in SQL Workshop > SQL Scripts. Requires RESTful Services (available on apex.oracle.com).
-- Resulting Redirect URI (register this in your Fusion identity-domain app):
--   https://<host>/ords/<workspace-schema-alias>/sf/oauth/callback
-- (SQL Workshop > RESTful Services > Modules > sf_oauth shows the exact base path.)
-- ============================================================================
set define off
begin
  ords.define_module(
    p_module_name    => 'sf_oauth',
    p_base_path      => '/sf/',
    p_items_per_page => 0);

  ords.define_template(
    p_module_name    => 'sf_oauth',
    p_pattern        => 'oauth/callback');

  ords.define_handler(
    p_module_name    => 'sf_oauth',
    p_pattern        => 'oauth/callback',
    p_method         => 'GET',
    p_source_type    => ords.source_type_plsql,
    p_source         => q'[
declare
  l_url varchar2(1000) := sf_api.cfg_public('APP_URL');
  l_msg varchar2(4000);
begin
  begin
    sf_api.oauth_callback(:code, :state, :error);
    l_msg := 'Almost done. Returning to the app...';
    l_url := l_url || '#oauth=' || :state;   -- the app finishes the sign-in with its own session
  exception when others then
    l_msg := 'Sign-in could not be completed: ' || sqlerrm;
    l_url := null;
  end;
  owa_util.mime_header('text/html', false, 'UTF-8');
  owa_util.http_header_close;
  htp.p('<!doctype html><meta charset="utf-8"><title>Fusion SQL Developer</title>'
    || case when l_url is not null then '<meta http-equiv="refresh" content="1;url=' || apex_escape.html_attribute(l_url) || '">' end
    || '<body style="font:16px Segoe UI,Arial;padding:40px"><p>' || apex_escape.html(l_msg) || '</p>'
    || case when l_url is not null then '<p><a href="' || apex_escape.html_attribute(l_url) || '">Continue</a></p>' end
    || '</body>');
end;]',
    p_items_per_page => 0);

  ords.define_parameter(p_module_name => 'sf_oauth', p_pattern => 'oauth/callback', p_method => 'GET',
    p_name => 'code',  p_bind_variable_name => 'code',  p_source_type => 'URI', p_param_type => 'STRING', p_access_method => 'IN');
  ords.define_parameter(p_module_name => 'sf_oauth', p_pattern => 'oauth/callback', p_method => 'GET',
    p_name => 'state', p_bind_variable_name => 'state', p_source_type => 'URI', p_param_type => 'STRING', p_access_method => 'IN');
  ords.define_parameter(p_module_name => 'sf_oauth', p_pattern => 'oauth/callback', p_method => 'GET',
    p_name => 'error', p_bind_variable_name => 'error', p_source_type => 'URI', p_param_type => 'STRING', p_access_method => 'IN');
  commit;
end;
/

-- Tell the app where to send the user back to (your APEX app's URL), and the redirect URI shown in the UI:
-- update sf_config set value = 'https://<host>/ords/r/<workspace>/fusion-sql/home' where name = 'APP_URL';
-- update sf_config set value = 'https://<host>/ords/<schema-alias>/sf/oauth/callback' where name = 'REDIRECT_URI';
-- commit;
