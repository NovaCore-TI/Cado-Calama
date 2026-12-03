import { NextRequest } from "next/server";
import { accessFailure, privateJson, requireDoctor } from "@/lib/doctor-auth";
import { readDoctorRecords } from "@/lib/doctor-records";
import { parseClinicalPageOptions } from "@/lib/request-body";

export async function GET(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    const page = parseClinicalPageOptions(request.nextUrl.searchParams);
    const data = await readDoctorRecords(doctor.id, "pacientes", null, page);
    return privateJson({ ok: true, data });
  } catch (error) {
    return accessFailure(error);
  }
}
