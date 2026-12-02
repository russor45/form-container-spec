// Angular's own packages are published partially compiled. A production build links them ahead of time; in
// tests they are compiled on first use, which needs the compiler. The library and the tests stay ahead of time.
import '@angular/compiler'
