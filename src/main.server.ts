import { BootstrapContext, bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/components/app.component.js';
import { config } from './app/app.config.server.js';
const bootstrap = (context: BootstrapContext) =>
  bootstrapApplication(AppComponent, config, context);
export default bootstrap;
