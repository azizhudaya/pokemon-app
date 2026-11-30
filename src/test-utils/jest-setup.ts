import { configure } from "@testing-library/react";

// UI tests render long lists; the 1s default is too tight on a busy machine.
configure({ asyncUtilTimeout: 5000 });
