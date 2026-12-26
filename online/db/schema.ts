import {sqliteTable,integer,text,check,index} from "drizzle-orm/sqlite-core"
import {sql} from "drizzle-orm"
// Version guards ensure that a failed compare-and-set aborts the whole D1 batch.
export const atlas = sqliteTable("atlas",{
  id:text("id").primaryKey(), rev:integer("rev").notNull(),
  data:text("data").notNull(), stamp:integer("stamp").notNull(),
  token:text("token").unique()
}, table=>[check("generation",sql`${table.rev} >= 0`), index("stale_rooms").on(table.stamp)])
