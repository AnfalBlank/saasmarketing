import { Global, Module } from "@nestjs/common";
import { MemoryService } from "./memory.service";
import { MemoryController } from "./memory.controller";
import { BrandsModule } from "@/brands/brands.module";

@Global()
@Module({
  imports: [BrandsModule],
  controllers: [MemoryController],
  providers: [MemoryService],
  exports: [MemoryService],
})
export class MemoryModule {}
