import { registerRootComponent } from 'expo';

import App from './App';
// La tarea de segundo plano debe definirse en el ámbito global, antes de montar la app.
import './src/services/segundoPlano';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
