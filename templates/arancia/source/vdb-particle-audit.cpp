// Count actual FLIP point records in the existing Mantaflow VDB cache.
#include <openvdb/openvdb.h>
#include <openvdb/io/File.h>
#include <openvdb/points/PointDataGrid.h>
#include <openvdb/points/PointCount.h>
#include <openvdb/points/AttributeArray.h>
#include <iostream>
#include <stdexcept>
int main(int argc,char**argv){
 openvdb::initialize();
 // Mantaflow registers these non-default truncated attribute types when
 // writing its point caches. Mirror its registrations before deserializing.
 using IntTrunc=openvdb::points::TypedAttributeArray<int,openvdb::points::TruncateCodec>;
 using VecTrunc=openvdb::points::TypedAttributeArray<openvdb::Vec3f,openvdb::points::TruncateCodec>;
 if(!IntTrunc::isRegistered())IntTrunc::registerType();
 if(!VecTrunc::isRegistered())VecTrunc::registerType();
 if(argc<2)return 2;
 try {
  for(int i=1;i<argc;++i){
   openvdb::io::File file(argv[i]);file.open(false);
   auto grid=file.readGrid("particles");
   auto pts=openvdb::gridPtrCast<openvdb::points::PointDataGrid>(grid);
   if(!pts)throw std::runtime_error("particles grid has unexpected type");
   std::cout<<argv[i]<<"\t"<<openvdb::points::pointCount(pts->tree())<<"\n";
   file.close();
  }
 }catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}
}
