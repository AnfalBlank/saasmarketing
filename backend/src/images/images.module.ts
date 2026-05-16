import { Module } from "@nestjs/common";
import { ImagesService } from "./images.service";
import { ImagesController } from "./images.controller";
import { BrandsModule } from "@/brands/brands.module";

@Module({
  imports: [BrandsModule],
  controllers: [ImagesController],
  providers: [ImagesService],
})
export class ImagesModule {}
