-- Qué jugadora real del equipo juega cada puesto del dibujo de un bloque
-- (decisiones 9 y 41). elemento_id es el id del elemento en el dibujo de la
-- copia del bloque. Al borrar el bloque se borran sus asignaciones; una
-- jugadora asignada no se puede borrar: la base lo impide (sin ON DELETE
-- CASCADE) y se da de baja (decisión 37).
-- Sin UNIQUE sobre (bloque_id, jugadora_id): intercambiar dos jugadoras lo
-- rompería a mitad del UPDATE. Que no se repita lo controla el servicio.
CREATE TABLE asignacion (
    bloque_id integer NOT NULL REFERENCES bloque (id) ON DELETE CASCADE,
    elemento_id varchar(100) NOT NULL,
    jugadora_id integer NOT NULL REFERENCES jugadora (id),
    PRIMARY KEY (bloque_id, elemento_id)
);

CREATE INDEX ix_asignacion_jugadora ON asignacion (jugadora_id);
