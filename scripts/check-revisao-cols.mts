import { sql, usingLocalDatabase } from "../src/lib/db.ts";

async function main() {
  console.log("localDb", usingLocalDatabase());
  const cols = await sql<{ column_name: string; table_name: string }>(
    `select table_name, column_name
     from information_schema.columns
     where table_name in ('contato_diretorio', 'grade_recorrente', 'evento')
       and column_name like 'revisado%'
     order by table_name, column_name`,
  );
  console.log("cols", cols);
  const mig = await sql<{ name: string }>(
    `select name from schema_migrations where name like '010%'`,
  );
  console.log("mig", mig);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
