# Data architecture
One CHUDUDI PostgreSQL cluster initially, organized by domain schemas. InnSync retains its operational PMS database. Logical layers: raw/source (object storage where appropriate), staging (validation/normalization), core governed entities, domain marts, semantic/KPI layer.
Candidate schemas: core, identity, hospitality (read models/extensions), customer, marketing, research, finance, operations, hr, ai, audit. Domain ownership prevents unrestricted writes. Redis for queues/cache, object storage for media/raw payloads; evaluate DuckDB/ClickHouse later.
Market observations are distinct from operational facts. Preserve source_id, observed_at, collected_at, stay_date, currency, collection_method, confidence_score, raw_payload_ref, data_license, job_id. Future price observations are not realized rates. HMIS physical storage and collection design require separate review.
Split physical stores when scale, sensitivity, availability or ownership warrants.
