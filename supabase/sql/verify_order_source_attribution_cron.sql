-- Click ID cleanup pg_cron doğrulama (production salt okunur).
-- Beklenti: order_source_attribution_click_id_cleanup job'ı tanımlı ve aktif.

SELECT jobid, jobname, schedule, active, command
FROM cron.job
WHERE jobname = 'order_source_attribution_click_id_cleanup';

-- Son çalıştırma kayıtları (pg_cron kuruluysa)
SELECT jobid, runid, job_pid, status, start_time, end_time
FROM cron.job_run_details
WHERE jobid IN (
  SELECT jobid FROM cron.job WHERE jobname = 'order_source_attribution_click_id_cleanup'
)
ORDER BY start_time DESC
LIMIT 10;