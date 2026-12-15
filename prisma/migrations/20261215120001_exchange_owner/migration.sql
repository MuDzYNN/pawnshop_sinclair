-- Owner uses the exchange and manages currencies from the start
UPDATE "rank" SET "permissions" = array_append("permissions", 'CREATE_EXCHANGES') WHERE "name" = 'Właściciel' AND NOT 'CREATE_EXCHANGES' = ANY("permissions");
UPDATE "rank" SET "permissions" = array_append("permissions", 'VIEW_EXCHANGES') WHERE "name" = 'Właściciel' AND NOT 'VIEW_EXCHANGES' = ANY("permissions");
UPDATE "rank" SET "permissions" = array_append("permissions", 'MANAGE_CURRENCIES') WHERE "name" = 'Właściciel' AND NOT 'MANAGE_CURRENCIES' = ANY("permissions");
