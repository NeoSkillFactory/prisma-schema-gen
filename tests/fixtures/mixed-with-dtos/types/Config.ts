export interface AppConfig {
  port: number;
  host: string;
  debug: boolean;
  logLevel: string;
}

export type DatabaseConfig = {
  url: string;
  pool: number;
  ssl: boolean;
};
