import { IsIn, IsNotEmpty, IsString } from "class-validator";

export class CheckoutDto {
  @IsIn(["professional", "enterprise"], { message: "Paket harus professional atau enterprise." })
  plan!: "professional" | "enterprise";

  @IsIn(["monthly", "yearly"], { message: "Siklus harus monthly atau yearly." })
  cycle!: "monthly" | "yearly";
}

export class SimulatePayDto {
  @IsString()
  @IsNotEmpty()
  externalId!: string;
}
