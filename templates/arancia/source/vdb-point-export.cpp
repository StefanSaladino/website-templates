// Count actual FLIP point records in the existing Mantaflow VDB cache.
#include <openvdb/openvdb.h>
#include <openvdb/io/File.h>
#include <openvdb/points/PointDataGrid.h>
#include <openvdb/points/PointCount.h>
#include <openvdb/points/AttributeArray.h>
#include <iostream>
#include <fstream>
#include <iomanip>
#include <filesystem>
#include <stdexcept>
int main(int argc,char**argv){
 openvdb::initialize();
 // Mantaflow registers these non-default truncated attribute types when
 // writing its point caches. Mirror its registrations before deserializing.
 using IntTrunc=openvdb::points::TypedAttributeArray<int,openvdb::points::TruncateCodec>;
 using VecTrunc=openvdb::points::TypedAttributeArray<openvdb::Vec3f,openvdb::points::TruncateCodec>;
 if(!IntTrunc::isRegistered())IntTrunc::registerType();
 if(!VecTrunc::isRegistered())VecTrunc::registerType();
 if(argc!=3)return 2;
 try {
  {const int i=1;
   openvdb::io::File file(argv[i]);file.open(false);
   auto grid=file.readGrid("particles");
   auto pts=openvdb::gridPtrCast<openvdb::points::PointDataGrid>(grid);
   if(!pts)throw std::runtime_error("particles grid has unexpected type");
   std::ofstream out(argv[2],std::ios::binary);
   if(!out)throw std::runtime_error("Cannot open point output");
   size_t count=0;
   for(auto leaf=pts->tree().cbeginLeaf();leaf;++leaf){
    openvdb::points::AttributeHandle<openvdb::Vec3f> handle(leaf->constAttributeArray("P"));
    for(auto idx=leaf->beginIndexOn();idx;++idx){
     openvdb::Vec3d pos=idx.getCoord().asVec3d()+openvdb::Vec3d(handle.get(*idx));
     float xyz[3]={float(pos.x()),float(pos.y()),float(pos.z())};
     out.write(reinterpret_cast<const char*>(xyz),sizeof(xyz));++count;
    }
   }
   if(count!=openvdb::points::pointCount(pts->tree()))throw std::runtime_error("Point extraction count mismatch");
   auto scale=pts->voxelSize();
   std::cout<<std::setprecision(12)<<count<<" "<<scale.x()<<" "<<scale.y()<<" "<<scale.z()<<"\n";
   file.close();
  }
 }catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}
}
