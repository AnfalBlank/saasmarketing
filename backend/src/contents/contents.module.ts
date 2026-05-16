import { Module } from "@nestjs/common";
import { ContentsService } from "./contents.service";
import { ContentsController } from "./contents.controller";
import { BrandsModule } from "@/brands/brands.module";

@Module({
  imports: [BrandsModule],
  controllers: [ContentsController],
  providers: [ContentsService],
  exports: [ContentsService],
})
export class ContentsModule {}
