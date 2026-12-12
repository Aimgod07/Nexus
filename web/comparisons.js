const guideComparisons = {
  FastAPI: [
    "Flask",
    "FastAPI builds validation and an API schema from type declarations. Flask leaves more of that contract to extensions and application code.",
    "How does invalid path input become an HTTP response?",
  ],
  React: [
    "Vue",
    "React commonly expresses UI through JSX and explicit state updates. Vue offers templates and reactive refs.",
    "Why do stable keys matter when a list is reordered?",
  ],
  NumPy: [
    "Python lists",
    "Dense arrays apply compiled operations to a shared dtype. Python lists are convenient for heterogeneous objects.",
    "When is a slice a view and when must you copy?",
  ],
  PostgreSQL: [
    "MongoDB",
    "Foreign keys and joins express cross-table constraints. Document embedding can simplify reads with a stable document boundary.",
    "How would you decide whether to add an index?",
  ],
  PyTorch: [
    "scikit-learn",
    "PyTorch exposes tensor operations and gradients. Scikit-learn offers fitted estimators with conventional fit and predict methods.",
    "When can a tensor retain a computation graph longer than expected?",
  ],
  Docker: [
    "Virtual machines",
    "Containers share the host kernel. A VM runs a guest kernel and can offer a different operating-system environment.",
    "What persists after an application container is replaced?",
  ],
  Git: [
    "A folder of file copies",
    "Commits record parent relationships and snapshots, enabling history traversal and merging.",
    "How do the working tree, index and commit differ?",
  ],
  Django: [
    "Flask",
    "Django provides integrated ORM, migrations and administration. Flask offers a smaller core and more assembly choices.",
    "How would you diagnose repeated queries in a list view?",
  ],
  Flask: [
    "Django",
    "Flask gives direct control over application organization. Django supplies integrated conventions for model-backed sites.",
    "What creates the lifetime of a request context?",
  ],
  Pandas: [
    "Polars",
    "Pandas aligns many operations by index. Polars emphasizes column expressions and optimizable lazy plans.",
    "Why could adding two series introduce missing values?",
  ],
  Polars: [
    "Pandas",
    "A lazy Polars query can optimize multiple expressions together. Pandas provides rich index-based alignment.",
    "Which filters can be pushed toward a file scan?",
  ],
  Matplotlib: [
    "A spreadsheet chart",
    "Code makes transformations and plot configuration reproducible. A spreadsheet offers rapid manual exploration.",
    "Why pass Axes explicitly when composing multiple plots?",
  ],
  TensorFlow: [
    "PyTorch",
    "Both support automatic differentiation. Compare tracing, deployment targets and the rest of your model pipeline.",
    "Which operations will a gradient tape record?",
  ],
  "Scikit-learn": [
    "PyTorch",
    "Scikit-learn pipelines cover classical estimators and preprocessing. PyTorch provides lower-level control of gradient training.",
    "Why must a scaler be inside a cross-validation pipeline?",
  ],
  OpenCV: [
    "NumPy",
    "OpenCV supplies optimized image-processing algorithms. NumPy exposes general array operations for custom transformations.",
    "How could an incorrect dtype change the behavior of an image operation?",
  ],
  Pydantic: [
    "Dataclasses",
    "Dataclasses generate structured Python objects. Pydantic adds parsing and runtime validation at boundaries.",
    "When would coercion conflict with the intended API contract?",
  ],
  SQLAlchemy: [
    "Direct SQL",
    "The expression API and ORM can share dialect and transaction logic. Direct SQL offers explicit control over each query.",
    "What distinguishes flush from commit?",
  ],
  Celery: [
    "Inline execution",
    "Workers decouple response latency from long tasks while introducing queues, retries and broker operation.",
    "How can a worker safely process the same job twice?",
  ],
  STL: [
    "A custom container",
    "Standard containers specify iterator and complexity guarantees. A specialized representation can optimize a narrower workload.",
    "When can vector growth invalidate an iterator?",
  ],
  Boost: [
    "Standard library",
    "Boost adds specialized capabilities beyond the selected C++ standard. Its dependencies and compilation cost vary by library.",
    "What changes when a fixed-width integer becomes arbitrary precision?",
  ],
  Qt: [
    "A command-line interface",
    "Qt supplies event-driven widgets and native integration at the cost of a larger runtime and event-loop constraints.",
    "How would you keep a long computation off the UI thread?",
  ],
  CMake: [
    "A hand-written build script",
    "Targets propagate usage requirements across generators. A small script can be simpler for a single toolchain.",
    "When should an include directory be PUBLIC?",
  ],
  "OpenCV for C++": [
    "OpenCV Python",
    "C++ exposes native integration and explicit lifetime control. Python bindings simplify exploration with arrays.",
    "How can a region of interest share storage with its parent?",
  ],
  Eigen: [
    "Hand-written loops",
    "Eigen expresses matrix operations compactly and can optimize expression evaluation. Explicit loops help when layout or algorithm choices are unusual.",
    "How could aliasing affect an in-place transpose?",
  ],
  "Unreal Engine": [
    "A standalone rendering library",
    "The engine supplies a world, object lifecycle and editor. A rendering library gives more control and requires application systems around it.",
    "Which actor behavior needs a tick and which can use an event?",
  ],
  JUCE: [
    "A general GUI toolkit",
    "JUCE combines audio device and plug-in interfaces with UI support. General GUI toolkits need separate audio integration.",
    "How can the UI update a gain value without blocking the audio thread?",
  ],
  gRPC: [
    "JSON over HTTP",
    "A typed protobuf contract and generated stubs help internal services. JSON endpoints are easy to inspect with general HTTP tools.",
    "What should a client do when a deadline expires after a write?",
  ],
  "Next.js": [
    "A client-only React app",
    "Framework routing and server rendering alter how data and code reach the browser. Client-only deployment can use static hosting.",
    "What must stay on the server when rendering a personalized page?",
  ],
  Vue: [
    "React",
    "Reactive refs and templates provide a different state-update model from React’s explicit state setters.",
    "What happens when you destructure a reactive property into a plain value?",
  ],
  Angular: [
    "A small view library",
    "Dependency injection and integrated conventions help large applications, while increasing the number of concepts needed for small ones.",
    "Which scope should own a user-specific service?",
  ],
  Svelte: [
    "React",
    "Svelte compiles templates into update logic. React reconciles rendered component output at runtime.",
    "Which state transition should trigger this component to update?",
  ],
  "Node.js": [
    "A worker-process service",
    "Event-driven I/O supports many waiting requests. CPU-heavy work needs explicit scheduling or isolation.",
    "What does a blocking loop do to unrelated requests?",
  ],
  Express: [
    "NestJS",
    "Express provides small routing primitives. NestJS adds modules, controllers and dependency injection.",
    "Where should terminal error-handling middleware appear?",
  ],
  NestJS: [
    "Express",
    "Modules and dependency injection make boundaries explicit and require more structure than simple middleware routes.",
    "How should a request-specific value reach a singleton provider?",
  ],
  Electron: [
    "A browser application",
    "Electron supplies desktop process integration and packages a browser runtime. A web application can ship with a smaller distribution footprint.",
    "What should a preload bridge expose to a renderer?",
  ],
  "React Native": [
    "WebView-based UI",
    "Native components participate in platform layout. A WebView can reuse an existing web interface more directly.",
    "Why does a long list benefit from virtualization?",
  ],
  "Three.js": [
    "Raw WebGL",
    "A scene graph simplifies object and camera management. Lower-level APIs offer more direct rendering control.",
    "Which resources need disposal after removing a mesh?",
  ],
  "Tailwind CSS": [
    "Component stylesheets",
    "Utilities compose design decisions in markup. Component stylesheets keep repeated rules under semantic selectors.",
    "How does the build discover which utilities to generate?",
  ],
  Vite: [
    "Serving raw source files",
    "Vite handles module transforms and production assets while requiring build configuration for specialized inputs.",
    "Which build-time values end up visible to clients?",
  ],
  Databases: [
    "Flat files",
    "Constraints and transactions help coordinate concurrent changes. Files are simple for isolated sequential workloads.",
    "Which invariant needs enforcement across writers?",
  ],
  SQL: [
    "Application-side aggregation",
    "Query planning and indexes can reduce transferred rows. In-memory aggregation can suit small preloaded data.",
    "How does a one-to-many join affect grouped totals?",
  ],
  MongoDB: [
    "PostgreSQL",
    "Embedding supports related data read together. Relational joins and constraints suit shared entities referenced across many records.",
    "When does an embedded array become a poor data boundary?",
  ],
  Redis: [
    "An in-process cache",
    "Redis shares values across service instances at a network and coordination cost. Process-local caches avoid network access.",
    "What should a client do after a cache miss?",
  ],
  Firebase: [
    "A custom backend",
    "Managed SDKs simplify setup while security rules and service limits shape the application.",
    "How would you test that two users cannot read each other’s notes?",
  ],
  Supabase: [
    "Direct database connections",
    "The API and authentication layer simplify client access. Row policies still decide which records a user can reach.",
    "What separates a publishable client credential from a privileged service credential?",
  ],
  "REST APIs": [
    "GraphQL",
    "Resource endpoints can use standard HTTP caching. GraphQL lets a client select a response shape from a schema.",
    "Which operations can a client safely retry?",
  ],
  GraphQL: [
    "REST",
    "Clients can request nested fields in one operation while server execution must control resolver work and authorization.",
    "How can a nested selection cause N+1 database queries?",
  ],
  Kubernetes: [
    "A single container host",
    "Reconciliation coordinates multiple workloads and nodes, adding operating complexity for small deployments.",
    "How does a readiness probe affect traffic routing?",
  ],
  GitHub: [
    "Local Git",
    "Git maintains repository history. GitHub hosts collaboration, review and automation around that history.",
    "Which checks should be required before merging a change?",
  ],
  AWS: [
    "A fixed local host",
    "Cloud resources can scale independently and incur usage-based costs. A local host has bounded capacity and direct control.",
    "Which assumptions determine compute and storage cost?",
  ],
  "CI/CD": [
    "Manual release",
    "Repeatable jobs produce an audit trail and consistent checks. A broken pipeline definition can repeat a bad release quickly.",
    "How should credentials differ between test and deployment jobs?",
  ],
  Linux: [
    "A container image",
    "A Linux kernel manages hardware and processes. A typical Linux container packages user space and shares its host kernel.",
    "Why is cached memory often reclaimable?",
  ],
  "System design": [
    "Single-instance deployment",
    "Distribution can increase capacity and availability but adds coordination and failure modes.",
    "Which measurement would justify splitting one service into two?",
  ],
  "Distributed systems": [
    "A single process",
    "Multiple nodes introduce partial failure and delayed communication. An in-process function has fewer uncertainty boundaries.",
    "Can a timeout alone prove a peer crashed?",
  ],
  Networking: [
    "Message-oriented transport",
    "TCP offers ordered bytes; the application defines frames. A message-oriented abstraction preserves message boundaries.",
    "How should a receiver handle an incomplete length prefix?",
  ],
  "Operating systems": [
    "Application-level scheduling",
    "The kernel arbitrates across processes. Application schedulers control work inside their own execution context.",
    "How can improving mean turnaround reduce fairness?",
  ],
  "Cybersecurity fundamentals": [
    "UI-only restrictions",
    "Server-side access checks evaluate the requester and record for every operation. UI controls only govern presentation.",
    "What test demonstrates isolation between two learner accounts?",
  ],
};
