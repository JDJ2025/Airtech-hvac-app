-- AirTech Tech Portal
-- Created: December 22, 2026
-- Purpose: Include checklist_type in inspection retrieval.
-- Original retrieval function remains unchanged.
-- Already applied and tested in Supabase.

BEGIN;

CREATE OR REPLACE FUNCTION
    public.get_accessible_inspections_v2()
RETURNS TABLE (
    inspection_id bigint,
    equipment_id bigint,
    customer_id bigint,
    inspection_date date,
    inspection_status text,
    completed_at timestamptz,
    test_result text,
    checklist_type text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT
        i.id,
        i.equipment_id,
        e.customer_id,
        i.inspection_date,
        i.inspections_status,
        i.completed_at,
        b.test_result,
        i.checklist_type
    FROM public.inspections i
    JOIN public.equipment e
        ON e.id = i.equipment_id
    LEFT JOIN public.backflow_tests b
        ON b.inspection_id = i.id
    WHERE auth.uid() IS NOT NULL
    AND (
        public.current_user_role() = 'admin'
        OR public.has_employee_access(e.customer_id)
        OR (
            public.has_customer_access(e.customer_id)
            AND i.inspections_status = 'completed'
            AND b.completed_at IS NOT NULL
        )
    )
    ORDER BY i.inspection_date DESC, i.id DESC;
$function$;

REVOKE ALL ON FUNCTION
    public.get_accessible_inspections_v2()
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.get_accessible_inspections_v2()
    TO authenticated;

COMMIT;
