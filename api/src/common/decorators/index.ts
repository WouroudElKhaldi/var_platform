// One import path for route metadata.
//
// The public-route marker is the auth library's own @AllowAnonymous() rather
// than a local decorator, because its AuthGuard is what reads that metadata —
// a competing local one would be ignored and the route would 401.
export { AllowAnonymous } from '@thallesp/nestjs-better-auth';
export { CurrentUser } from './current-user.decorator';

// Access control. `RequireArea` gates a dashboard section at view/edit,
// `RequireAction` gates a single operation, `RequireAny` mixes the two where a
// route is legitimately reachable more than one way.
export { RequireArea, RequireAction, RequireAny } from '../access/access.decorators';
