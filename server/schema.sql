-- No names, no accounts, no locations. An address only means something to Google, Apple, Mozilla or Microsoft.
CREATE TABLE IF NOT EXISTS subscribers (
  number INTEGER PRIMARY KEY,
  address TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  p256dh TEXT,
  auth TEXT,
  region TEXT NOT NULL,
  -- The town that was chosen, and where the town is.
  town TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  radius INTEGER NOT NULL,
  magnitude INTEGER NOT NULL,
  lang TEXT NOT NULL
);
-- Earthquakes of the last hours that were already sent, with the strongest magnitude that was sent.
CREATE TABLE IF NOT EXISTS sent (
  id TEXT PRIMARY KEY,
  time INTEGER NOT NULL,
  longitude REAL NOT NULL,
  latitude REAL NOT NULL,
  magnitude REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS state (name TEXT PRIMARY KEY, value INTEGER NOT NULL);
