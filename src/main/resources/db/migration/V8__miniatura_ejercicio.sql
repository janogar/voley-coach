-- Versión reducida del dibujo para las listas (decisión 68): posiciones
-- iniciales visibles y flechas del primer movimiento (pasos[1]).
ALTER TABLE ejercicio ADD COLUMN miniatura jsonb;

UPDATE ejercicio e
SET miniatura = calc.miniatura
FROM (
    SELECT
        e2.id,
        jsonb_build_object(
            'version', 1,
            'elementos', el.lista,
            'pasos', CASE
                WHEN p1.posiciones = '{}'::jsonb
                    THEN jsonb_build_array(jsonb_build_object('posiciones', p0.posiciones))
                ELSE jsonb_build_array(
                    jsonb_build_object('posiciones', p0.posiciones),
                    jsonb_build_object('posiciones', p1.posiciones)
                )
            END
        ) AS miniatura
    FROM ejercicio e2
    CROSS JOIN LATERAL (
        SELECT COALESCE(jsonb_object_agg(kv.key, kv.value), '{}'::jsonb) AS posiciones
        FROM jsonb_each(
            CASE
                WHEN jsonb_typeof(e2.dibujo->'pasos'->0->'posiciones') = 'object'
                    THEN e2.dibujo->'pasos'->0->'posiciones'
                ELSE '{}'::jsonb
            END
        ) AS kv(key, value)
        WHERE jsonb_typeof(kv.value) = 'object'
          AND jsonb_typeof(kv.value->'x') = 'number'
          AND jsonb_typeof(kv.value->'y') = 'number'
          AND kv.value->'visible' IS DISTINCT FROM 'false'::jsonb
    ) p0
    CROSS JOIN LATERAL (
        SELECT COALESCE(jsonb_agg(elem.val ORDER BY elem.ord), '[]'::jsonb) AS lista
        FROM jsonb_array_elements(e2.dibujo->'elementos') WITH ORDINALITY AS elem(val, ord)
        WHERE p0.posiciones ? (elem.val->>'id')
    ) el
    CROSS JOIN LATERAL (
        SELECT COALESCE(jsonb_object_agg(kv.key, kv.value), '{}'::jsonb) AS posiciones
        FROM jsonb_each(
            CASE
                WHEN jsonb_array_length(e2.dibujo->'pasos') >= 2
                     AND jsonb_typeof(e2.dibujo->'pasos'->1->'posiciones') = 'object'
                    THEN e2.dibujo->'pasos'->1->'posiciones'
                ELSE '{}'::jsonb
            END
        ) AS kv(key, value)
        WHERE p0.posiciones ? kv.key
          AND jsonb_typeof(kv.value) = 'object'
          AND kv.value->'visible' IS DISTINCT FROM 'false'::jsonb
          AND (
              CASE
                  WHEN jsonb_typeof(kv.value->'x') = 'number'
                      THEN (kv.value->>'x')::numeric <> (p0.posiciones->kv.key->>'x')::numeric
                  ELSE false
              END
              OR CASE
                  WHEN jsonb_typeof(kv.value->'y') = 'number'
                      THEN (kv.value->>'y')::numeric <> (p0.posiciones->kv.key->>'y')::numeric
                  ELSE false
              END
          )
    ) p1
) calc
WHERE e.id = calc.id;

ALTER TABLE ejercicio ALTER COLUMN miniatura SET NOT NULL;
