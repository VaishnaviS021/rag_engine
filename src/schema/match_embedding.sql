CREATE OR REPLACE FUNCTION match_embeddings (
  query_embedding vector(768),  -- Must match your embedding dimension
  match_threshold float DEFAULT 0.5,
  match_count int DEFAULT 5
)
RETURNS TABLE (
  id uuid,
  document_id uuid,
  chunk_text text,
  chunk_index int,
  page_name text,
  page_number int,
  url text,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    ed.id,
    ed.document_id,
    ed.chunk_text,
    ed.chunk_index,
    sd.page_name,
    sd.page_number,
    sd.url,
    -- Calculate cosine similarity (1 - cosine distance)
    1 - (ed.embedding_vector <=> query_embedding) AS similarity
  FROM
    embedding_documents ed
  INNER JOIN
    sample_documents sd ON ed.document_id = sd.id
  WHERE
    -- Filter by similarity threshold
    1 - (ed.embedding_vector <=> query_embedding) > match_threshold
  ORDER BY
    -- Order by similarity (highest first)
    ed.embedding_vector <=> query_embedding ASC
  LIMIT match_count;
END;
$$;


CREATE INDEX IF NOT EXISTS embedding_documents_embedding_idx 
ON embedding_documents 
USING hnsw (embedding_vector vector_cosine_ops);
