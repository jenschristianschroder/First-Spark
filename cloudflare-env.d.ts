declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    FIRST_SPARK_ADMIN_EMAILS?: string;
    BUCKET?: R2Bucket;
  }
}
