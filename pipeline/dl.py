import duckdb,time
c=duckdb.connect()
c.execute("load httpfs;load spatial;set s3_region='us-west-2';set preserve_insertion_order=false;")
B="bbox.xmin<-93.02 and bbox.xmax>-93.74 and bbox.ymin<45.11 and bbox.ymax>44.82"
R="s3://overturemaps-us-west-2/release/2026-12-16.0"
Q={
"buildings":("buildings/building","id,ST_AsWKB(geometry) g,height,num_floors,class,subtype,roof_shape,roof_color,facade_color,names.primary as name,has_parts"),
"parts":("buildings/building_part","id,building_id,ST_AsWKB(geometry) g,height,min_height,num_floors,roof_shape"),
"water":("base/water","ST_AsWKB(geometry) g,subtype,class,names.primary as name"),
"landuse":("base/land_use","ST_AsWKB(geometry) g,subtype,class,names.primary as name"),
"land":("base/land","ST_AsWKB(geometry) g,subtype,class"),
"landcover":("base/land_cover","ST_AsWKB(geometry) g,subtype"),
"infra":("base/infrastructure","ST_AsWKB(geometry) g,subtype,class,names.primary as name,height"),
"roads":("transportation/segment","ST_AsWKB(geometry) g,subtype,class,names.primary as name,to_json(road_flags) flags"),
"places":("places/place","names.primary as name,taxonomy.primary as cat,confidence,bbox.xmin x,bbox.ymin y"),
"divisions":("divisions/division","names.primary as name,subtype,class,population,bbox.xmin x,bbox.ymin y"),
}
import sys
for k,(p,cols) in ((k,Q[k]) for k in sys.argv[1:]):
    t=time.time()
    try:
        c.execute(f"copy (select {cols} from read_parquet('{R}/theme={p.split('/')[0]}/type={p.split('/')[1]}/*',hive_partitioning=0) where {B}) to '../data/{k}.parquet'")
        print(k,c.execute(f"select count(*) from '../data/{k}.parquet'").fetchone(),round(time.time()-t),flush=True)
    except Exception as e: print(k,"ERR",str(e)[:400],flush=True)
