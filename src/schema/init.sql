-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;

-- Create sample_documents table
CREATE TABLE IF NOT EXISTS public.sample_documents (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    page_number int,
    page_name text,
    url text,
    content text,
    created_at timestamp with time zone DEFAULT now()
);

-- Create embedding_documents table
CREATE TABLE IF NOT EXISTS public.embedding_documents (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id uuid REFERENCES public.sample_documents(id),
    chunk_text text,
    chunk_index int,
    embedding_vector vector(768)
);
