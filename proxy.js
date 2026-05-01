import { NextResponse } from 'next/server';

export function proxy(request) {
  const { pathname } = request.nextUrl;

  // Redirect root → /store
  if (pathname === '/') {
    return NextResponse.redirect(new URL('/store', request.url));
  }

  // Continue normally
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all routes except:
     * - Next internals
     * - static assets
     * - images
     * - favicon
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};

// import { NextResponse } from 'next/server';
//
// export function proxy(request) {
//   const { pathname } = request.nextUrl;
//
//   // Redirect root to store
//   if (pathname === '/') {
//     return NextResponse.redirect(new URL('/store', request.url));
//   }
//
//   // Allow all other routes to proceed normally
//   // Admin auth is handled client-side with Zustand persist
//   return NextResponse.next();
// }
//
// export const config = {
//   matcher: [
//     /*
//      * Match all request paths except for the ones starting with:
//      * - _next/static (static files)
//      * - _next/image (image optimization files)
//      * - favicon.ico (favicon file)
//      * - public folder
//      */
//     '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
//   ],
// };
