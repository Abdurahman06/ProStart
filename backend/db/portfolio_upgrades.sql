ALTER TABLE portfolios ADD COLUMN role VARCHAR(200) DEFAULT '';
ALTER TABLE portfolios ADD COLUMN technologies JSONB DEFAULT '[]'::jsonb;
ALTER TABLE portfolios ADD COLUMN achievements TEXT DEFAULT '';
ALTER TABLE portfolios ADD COLUMN gallery_urls JSONB DEFAULT '[]'::jsonb;
