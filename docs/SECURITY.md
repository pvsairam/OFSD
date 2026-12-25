# Security model & honest limits

* **Queries run as the pod's database user, not as you.** BI Publisher runs every query as the pod's **database user for that data source**, not as you. On a real pod the user returned was `FUSION_RUNTIME`. So Fusion's per-user data security does not apply to what a query can read. Your login is only used to reach BI Publisher and to write into your own folder. Anyone who can use a connection can read whatever that database user can read. This is inherent to every tool that runs SQL through BI Publisher. Keep connections to people you trust, and prefer an account that can only reach BI Publisher.
* **Read-only by construction.** The PL/SQL layer only accepts `SELECT` and `WITH`, SQL is wrapped in a subquery for paging, and BI Publisher only opens cursors, so DML, DDL and PL/SQL are refused.
* **Per-user isolation.** Every query on `SF_CONNECTION`, `SF_HISTORY`, `SF_SNIPPET` filters on `APP_USER`; `run` refuses a connection id you do not own.
* **Secrets at rest.** Passwords, client secrets and tokens are encrypted with a per-install 256 bit key kept in `SF_CONFIG`. Free APEX workspaces do not grant `DBMS_CRYPTO`, so the cipher is built from the SQL function `STANDARD_HASH` (SHA-512 in counter mode, random 16 byte IV per value, 16 byte integrity tag). This is a sound construction but it is home-made, not a reviewed standard like AES-GCM. If `DBMS_CRYPTO` is available to you, a future version can use it.
  **Limit:** the key lives in the same schema, so a database admin or anyone with SQL access to the schema can decrypt. It protects against casual exposure (exports, screenshots, SQL injection reading one table), not against the schema owner.
  Hardening options: store the key in an APEX *Web Credential* / OCI Vault, or move to OAuth refresh tokens only.
* **Do not host one shared public instance for strangers' production credentials.** That is why the recommended distribution is *each user imports into their own workspace*.
* **SSRF:** `pod_url` is user-supplied and called server-side. If you run a multi-tenant instance, restrict it to `https://*.oraclecloud.com` (add a check in `sf_api.run_sql`).
* **OAuth state** is a 128-bit random one-time value valid 15 minutes and bound to the signed-in user.
* Use a **least-privilege integration user** for basic auth. Query history may contain sensitive literals: it is stored per user and capped at 500 rows; *SQL History → Clear* wipes it.
* Report vulnerabilities privately via GitHub Security Advisories.
