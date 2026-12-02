import { getNeonAuthHandler } from '@/lib/auth/neon'

interface RouteContext {
  params: Promise<{ path: string[] }>
}

export async function GET(request: Request, context: RouteContext) {
  return getNeonAuthHandler().GET(request, context)
}

export async function POST(request: Request, context: RouteContext) {
  return getNeonAuthHandler().POST(request, context)
}

export async function PUT(request: Request, context: RouteContext) {
  return getNeonAuthHandler().PUT(request, context)
}

export async function DELETE(request: Request, context: RouteContext) {
  return getNeonAuthHandler().DELETE(request, context)
}

export async function PATCH(request: Request, context: RouteContext) {
  return getNeonAuthHandler().PATCH(request, context)
}
