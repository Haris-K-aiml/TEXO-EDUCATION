/* TEXO – built-in knowledge: career roadmaps, interview questions, starter notes */

const ROADMAPS = {
  web: {
    title: "Web Developer", emoji: "🌐",
    steps: [
      { t: "HTML & CSS fundamentals", d: "Semantic HTML, forms, flexbox, grid, responsive layouts.", hrs: 25, link: "https://developer.mozilla.org/en-US/docs/Learn" },
      { t: "JavaScript essentials", d: "Variables, functions, arrays/objects, DOM, events, fetch & promises.", hrs: 40, link: "https://javascript.info" },
      { t: "Git & GitHub", d: "Commits, branches, pull requests, publishing a portfolio.", hrs: 8, link: "https://docs.github.com/en/get-started" },
      { t: "A frontend framework (React)", d: "Components, state, props, hooks, routing.", hrs: 40, link: "https://react.dev/learn" },
      { t: "Backend basics (Node + Express)", d: "REST APIs, authentication, environment variables.", hrs: 35, link: "https://roadmap.sh/nodejs" },
      { t: "Databases", d: "SQL basics + one NoSQL database; design simple schemas.", hrs: 25, link: "https://www.freecodecamp.org/learn" },
      { t: "Build & deploy 3 projects", d: "Portfolio, a CRUD app, a full-stack app. Deploy them live.", hrs: 60, link: "https://roadmap.sh/frontend" }
    ]
  },
  data: {
    title: "Data Analyst", emoji: "📊",
    steps: [
      { t: "Excel / Google Sheets", d: "Formulas, pivot tables, charts, data cleaning.", hrs: 15, link: "https://www.khanacademy.org" },
      { t: "SQL", d: "SELECT, JOIN, GROUP BY, window functions.", hrs: 30, link: "https://sqlbolt.com" },
      { t: "Python for data", d: "pandas, numpy, matplotlib; clean and explore datasets.", hrs: 40, link: "https://www.kaggle.com/learn" },
      { t: "Statistics basics", d: "Distributions, hypothesis tests, correlation vs causation.", hrs: 25, link: "https://www.khanacademy.org/math/statistics-probability" },
      { t: "Dashboards (Power BI / Tableau)", d: "Turn analysis into a story stakeholders understand.", hrs: 20, link: "https://public.tableau.com" },
      { t: "Portfolio of 3 case studies", d: "Real datasets, clear questions, written insights.", hrs: 40, link: "https://www.kaggle.com/datasets" }
    ]
  },
  ai: {
    title: "AI / ML Engineer", emoji: "🤖",
    steps: [
      { t: "Python & math foundations", d: "Python, linear algebra, probability, calculus intuition.", hrs: 50, link: "https://www.khanacademy.org/math" },
      { t: "Data handling", d: "numpy, pandas, visualisation, train/test splits.", hrs: 25, link: "https://www.kaggle.com/learn" },
      { t: "Classical machine learning", d: "Regression, trees, clustering, evaluation metrics.", hrs: 45, link: "https://www.coursera.org/learn/machine-learning" },
      { t: "Deep learning", d: "Neural nets, CNNs, transformers with PyTorch.", hrs: 60, link: "https://pytorch.org/tutorials" },
      { t: "Working with LLMs", d: "Prompting, RAG, tool use, evaluating outputs.", hrs: 30, link: "https://huggingface.co/learn/llm-course" },
      { t: "Ship an ML project", d: "Train, wrap in an API, deploy, document results.", hrs: 50, link: "https://huggingface.co/learn" }
    ]
  },
  mobile: {
    title: "Mobile App Developer", emoji: "📱",
    steps: [
      { t: "Programming basics", d: "Dart or Kotlin/Swift fundamentals, OOP.", hrs: 30, link: "https://dart.dev/guides" },
      { t: "UI building blocks", d: "Layouts, navigation, lists, forms, themes.", hrs: 30, link: "https://docs.flutter.dev" },
      { t: "State management", d: "Provider/Riverpod or equivalent; clean architecture.", hrs: 25, link: "https://docs.flutter.dev/data-and-backend/state-mgmt" },
      { t: "Networking & storage", d: "REST calls, JSON, local DB, Firebase.", hrs: 25, link: "https://firebase.google.com/docs" },
      { t: "Publish an app", d: "Icons, signing, store listing, user feedback.", hrs: 20, link: "https://docs.flutter.dev/deployment" }
    ]
  },
  cyber: {
    title: "Cybersecurity Analyst", emoji: "🛡️",
    steps: [
      { t: "Networking & OS basics", d: "TCP/IP, DNS, HTTP, Linux command line.", hrs: 35, link: "https://www.cisco.com/c/en/us/training-events/training-certifications/exams.html" },
      { t: "Security fundamentals", d: "CIA triad, threats, cryptography basics, IAM.", hrs: 30, link: "https://www.cybrary.it" },
      { t: "Web security", d: "OWASP Top 10, injection, XSS, auth flaws.", hrs: 30, link: "https://owasp.org/www-project-top-ten" },
      { t: "Hands-on labs", d: "TryHackMe / HackTheBox beginner paths, CTFs.", hrs: 50, link: "https://tryhackme.com" },
      { t: "Defensive tooling", d: "SIEM, logs, incident response workflow.", hrs: 30, link: "https://www.sans.org/blog" }
    ]
  },
  design: {
    title: "UI/UX Designer", emoji: "🎨",
    steps: [
      { t: "Design principles", d: "Hierarchy, spacing, colour, typography, accessibility.", hrs: 20, link: "https://www.nngroup.com/articles" },
      { t: "Figma essentials", d: "Frames, auto-layout, components, prototyping.", hrs: 25, link: "https://help.figma.com" },
      { t: "User research", d: "Interviews, personas, journey maps, usability tests.", hrs: 25, link: "https://www.interaction-design.org" },
      { t: "Design systems", d: "Tokens, component libraries, documentation.", hrs: 20, link: "https://material.io/design" },
      { t: "Case-study portfolio", d: "3 end-to-end projects with process and outcomes.", hrs: 45, link: "https://www.behance.net" }
    ]
  }  ,
  swe: {
    title: "Software Engineer (SDE)", emoji: "💻",
    steps: [
      { t: "Programming fundamentals (C++, Java or Python)", d: "Variables, loops, functions, recursion, basic OOP.", hrs: 40, link: "https://cs50.harvard.edu/x" },
      { t: "Data structures & algorithms", d: "Arrays, linked lists, stacks, queues, trees, graphs, hashing, sorting, complexity.", hrs: 80, link: "https://www.geeksforgeeks.org/data-structures/" },
      { t: "Daily problem solving", d: "Solve easy → medium problems regularly; learn patterns (two pointers, DP, BFS/DFS).", hrs: 80, link: "https://leetcode.com" },
      { t: "CS core subjects", d: "Operating systems, DBMS, computer networks, OOP — the usual interview rounds.", hrs: 60, link: "https://nptel.ac.in" },
      { t: "System design basics", d: "APIs, databases, caching, load balancing, scaling a small service.", hrs: 30, link: "https://roadmap.sh/system-design" },
      { t: "Projects & GitHub", d: "2–3 projects with clean code, README and a live demo.", hrs: 50, link: "https://docs.github.com/en/get-started" },
      { t: "Resume & mock interviews", d: "Practise coding rounds, HR questions and the TEXO MCQ quizzes.", hrs: 20, link: "https://www.hackerrank.com/interview/preparation-kits" }
    ]
  },
  python: {
    title: "Python Developer", emoji: "🐍",
    steps: [
      { t: "Python basics", d: "Syntax, data types, functions, files, error handling.", hrs: 25, link: "https://docs.python.org/3/tutorial/" },
      { t: "OOP, modules & virtual environments", d: "Classes, packages, pip, venv, writing clean code.", hrs: 20, link: "https://realpython.com" },
      { t: "A web framework (Flask or Django)", d: "Routes, templates, forms, authentication.", hrs: 40, link: "https://docs.djangoproject.com/en/stable/intro/tutorial01/" },
      { t: "Databases & ORMs", d: "SQL basics, SQLite/PostgreSQL, models and migrations.", hrs: 25, link: "https://www.sqlitetutorial.net" },
      { t: "APIs & testing", d: "REST APIs, the requests library, writing tests with pytest.", hrs: 20, link: "https://docs.pytest.org" },
      { t: "Build & deploy 2 projects", d: "A REST API and a full web app, deployed online.", hrs: 40, link: "https://roadmap.sh/python" }
    ]
  },
  java: {
    title: "Java Developer", emoji: "☕",
    steps: [
      { t: "Core Java", d: "Syntax, classes, interfaces, exceptions, generics.", hrs: 40, link: "https://dev.java/learn/" },
      { t: "OOP & collections", d: "Inheritance, polymorphism, List/Set/Map, streams.", hrs: 30, link: "https://docs.oracle.com/javase/tutorial/" },
      { t: "SQL & JDBC", d: "Relational databases and connecting Java to them.", hrs: 20, link: "https://www.w3schools.com/sql/" },
      { t: "Spring Boot", d: "Dependency injection, controllers, REST APIs, JPA.", hrs: 45, link: "https://spring.io/guides" },
      { t: "Testing with JUnit", d: "Unit and integration tests for your services.", hrs: 25, link: "https://junit.org/junit5/docs/current/user-guide/" },
      { t: "Build & deploy a full project", d: "A secured REST backend with a database, deployed online.", hrs: 40, link: "https://roadmap.sh/java" }
    ]
  },
  cloud: {
    title: "Cloud & DevOps Engineer", emoji: "☁️",
    steps: [
      { t: "Linux & the command line", d: "Files, permissions, processes, shell scripting.", hrs: 25, link: "https://linuxjourney.com" },
      { t: "Networking basics", d: "IP, DNS, HTTP, firewalls, load balancers.", hrs: 20, link: "https://www.cloudflare.com/learning/" },
      { t: "Git & CI/CD", d: "Branching, pull requests, automated builds and tests.", hrs: 25, link: "https://docs.github.com/en/actions" },
      { t: "Docker & containers", d: "Images, containers, Dockerfiles, compose.", hrs: 25, link: "https://docs.docker.com/get-started/" },
      { t: "A cloud platform (AWS or Azure free tier)", d: "Compute, storage, networking, IAM, billing alerts.", hrs: 40, link: "https://aws.amazon.com/training/digital/" },
      { t: "Kubernetes & Infrastructure as Code", d: "Deployments, services, Terraform basics.", hrs: 40, link: "https://kubernetes.io/docs/tutorials/" },
      { t: "Monitoring + a deployed project", d: "Logs, metrics, alerts; deploy an app with a pipeline.", hrs: 30, link: "https://roadmap.sh/devops" }
    ]
  },
  qa: {
    title: "Software Tester (QA)", emoji: "🧪",
    steps: [
      { t: "Testing fundamentals", d: "Test levels, black/white-box, SDLC and STLC.", hrs: 20, link: "https://www.istqb.org" },
      { t: "Test cases, bug reports & Jira", d: "Write clear cases, report reproducible bugs, track them.", hrs: 15, link: "https://www.atlassian.com/software/jira/guides" },
      { t: "SQL & API testing", d: "Query test data; test REST APIs with Postman.", hrs: 25, link: "https://learning.postman.com" },
      { t: "Test automation", d: "Selenium or Playwright with a programming language.", hrs: 40, link: "https://playwright.dev/docs/intro" },
      { t: "CI & performance testing basics", d: "Run tests in a pipeline; load-test with JMeter.", hrs: 20, link: "https://jmeter.apache.org" },
      { t: "A test-plan portfolio", d: "A real project with a test plan, cases, bug reports and automation.", hrs: 25, link: "https://roadmap.sh/qa" }
    ]
  },
  embedded: {
    title: "Embedded & IoT Engineer", emoji: "🔌",
    steps: [
      { t: "C programming", d: "Pointers, memory, bitwise operations, structs.", hrs: 40, link: "https://www.learn-c.org" },
      { t: "Electronics basics", d: "Voltage, current, resistors, transistors, reading datasheets.", hrs: 30, link: "https://learn.sparkfun.com/tutorials" },
      { t: "Arduino projects", d: "Sensors, LEDs, motors and serial communication.", hrs: 30, link: "https://docs.arduino.cc" },
      { t: "Microcontrollers & protocols", d: "Timers, interrupts, ADC, I2C, SPI, UART.", hrs: 40, link: "https://learn.adafruit.com" },
      { t: "Raspberry Pi & IoT cloud", d: "Linux on a board, MQTT, sending sensor data to the cloud.", hrs: 35, link: "https://www.raspberrypi.com/documentation/" },
      { t: "Build a connected device", d: "A complete sensor-to-dashboard project with documentation.", hrs: 50, link: "https://www.hackster.io" }
    ]
  },
  dataeng: {
    title: "Data Engineer", emoji: "🧱",
    steps: [
      { t: "SQL & Python", d: "Joins, window functions, pandas, scripting.", hrs: 50, link: "https://www.kaggle.com/learn" },
      { t: "Databases & data modelling", d: "Relational design, star schema, indexes.", hrs: 30, link: "https://www.postgresql.org/docs/current/tutorial.html" },
      { t: "ETL & pipelines", d: "Extract, transform, load; scheduling with Airflow.", hrs: 35, link: "https://airflow.apache.org/docs/" },
      { t: "Big data with Spark", d: "DataFrames, partitions, batch processing.", hrs: 40, link: "https://spark.apache.org/docs/latest/" },
      { t: "Cloud data warehouses", d: "Load and query data in a warehouse such as Snowflake or BigQuery.", hrs: 30, link: "https://docs.snowflake.com/en/user-guide-getting-started" },
      { t: "An end-to-end pipeline project", d: "Ingest, clean, store and dashboard real data.", hrs: 40, link: "https://github.com/DataTalksClub/data-engineering-zoomcamp" }
    ]
  },
  gamedev: {
    title: "Game Developer", emoji: "🎮",
    steps: [
      { t: "Programming (C# or C++)", d: "Syntax, OOP, game loops.", hrs: 40, link: "https://learn.microsoft.com/dotnet/csharp/tour-of-csharp/" },
      { t: "Maths & physics for games", d: "Vectors, matrices, collisions, basic physics.", hrs: 25, link: "https://www.khanacademy.org/math/linear-algebra" },
      { t: "Unity or Godot basics", d: "Scenes, sprites, input, scripting, UI.", hrs: 40, link: "https://learn.unity.com" },
      { t: "A 2D game for a game jam", d: "Finish a small game in a few days.", hrs: 30, link: "https://itch.io/jams" },
      { t: "3D, animation & game AI", d: "3D models, animation, pathfinding, enemy behaviour.", hrs: 40, link: "https://docs.godotengine.org" },
      { t: "Publish a game + portfolio", d: "Release on itch.io and show your work.", hrs: 40, link: "https://itch.io" }
    ]
  },
  ba: {
    title: "Business Analyst", emoji: "📈",
    steps: [
      { t: "Business & domain basics", d: "How companies make money, KPIs, basic finance.", hrs: 20, link: "https://www.khanacademy.org/economics-finance-domain" },
      { t: "Excel & SQL", d: "Pivot tables, lookups, joins, basic queries.", hrs: 35, link: "https://support.microsoft.com/excel" },
      { t: "Requirements, user stories & process maps", d: "Gather needs, write user stories, draw flows.", hrs: 25, link: "https://www.atlassian.com/agile/project-management/user-stories" },
      { t: "Dashboards (Power BI)", d: "Turn data into clear visuals and recommendations.", hrs: 25, link: "https://learn.microsoft.com/power-bi/" },
      { t: "Agile & Scrum", d: "Sprints, backlogs, ceremonies, working with developers.", hrs: 15, link: "https://scrumguides.org" },
      { t: "Case studies & communication", d: "Solve 3 business cases and present your findings.", hrs: 30, link: "https://www.kaggle.com/datasets" }
    ]
  },
  marketing: {
    title: "Digital Marketing", emoji: "📣",
    steps: [
      { t: "Marketing fundamentals", d: "Audience, funnel, branding, the 4 Ps.", hrs: 20, link: "https://academy.hubspot.com" },
      { t: "SEO & content", d: "Keywords, on-page SEO, writing useful content.", hrs: 30, link: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide" },
      { t: "Social media & paid ads", d: "Organic posting, Google and Meta ads basics.", hrs: 30, link: "https://skillshop.withgoogle.com" },
      { t: "Analytics", d: "Track visits, conversions and campaign results.", hrs: 20, link: "https://skillshop.withgoogle.com" },
      { t: "Email marketing & copywriting", d: "Subject lines, newsletters, calls to action.", hrs: 20, link: "https://academy.hubspot.com/courses/email-marketing" },
      { t: "Run a real campaign", d: "Promote a small project and document the results.", hrs: 40, link: "https://www.canva.com/learn/" }
    ]
  }
};

/* Mock-interview MCQ bank. Each question: [question, CORRECT option, wrong, wrong, wrong, explanation].
 * The correct option is written first; TEXO shuffles the options every time a quiz starts. */
const MCQ_BANK = {
  web: { title: "Web Developer", emoji: "🌐", qs: [
    ["Which CSS property makes flex items stack in a column?", "flex-direction: column", "align-items: column", "flex-flow: wrap", "display: column", "flex-direction sets the main axis of a flex container."],
    ["What does === do in JavaScript?", "Compares value and type", "Compares value only", "Assigns a value", "Compares memory addresses only", "=== is strict equality: no type conversion happens."],
    ["Which HTML element is meant for the main navigation links?", "<nav>", "<menu-bar>", "<links>", "<header-nav>", "<nav> is the semantic element for major navigation blocks."],
    ["In React, which hook keeps local state in a component?", "useState", "useFetch", "useRoute", "useClass", "useState returns the current value and a setter function."],
    ["Order of the CSS box model from inside to outside?", "Content, padding, border, margin", "Content, border, padding, margin", "Margin, border, padding, content", "Padding, content, margin, border", "Content sits in the middle, then padding, border and margin outside it."],
    ["Which HTTP status code means 'Not Found'?", "404", "200", "500", "301", "404 means the server cannot find the requested resource."],
    ["What does async/await mainly simplify?", "Working with Promises", "Styling pages", "Database design", "Image loading", "async/await lets you write Promise code in a straight-line style."],
    ["Which array method adds an item to the end?", "push()", "pop()", "shift()", "splice(0)", "push() appends; pop() removes the last item."]
  ] },
  data: { title: "Data Analyst", emoji: "📊", qs: [
    ["Which SQL clause filters groups after aggregation?", "HAVING", "WHERE", "ORDER BY", "LIMIT", "WHERE filters rows before grouping; HAVING filters groups."],
    ["Which measure is least affected by outliers?", "Median", "Mean", "Range", "Sum", "The median depends on the middle value, not extreme values."],
    ["Which JOIN keeps all rows from the left table?", "LEFT JOIN", "INNER JOIN", "CROSS JOIN", "SELF JOIN", "LEFT JOIN returns every left row, with NULLs where nothing matches."],
    ["In pandas, which function shows the first rows of a DataFrame?", "head()", "top()", "first_rows()", "peek()", "df.head() shows the first 5 rows by default."],
    ["A p-value below 0.05 usually means…", "Evidence against the null hypothesis", "The null hypothesis is proven true", "The sample is too small", "The data has no outliers", "Small p-values mean the result is unlikely if the null hypothesis were true."],
    ["Which chart best shows change over time?", "Line chart", "Pie chart", "Scatter of names", "Treemap", "Line charts connect points in time order."],
    ["A correlation coefficient of −1 means…", "A perfect negative linear relationship", "No relationship", "A perfect positive relationship", "Causation", "−1 means one variable falls exactly as the other rises (linearly)."],
    ["Which is part of data cleaning?", "Handling missing values and duplicates", "Training a neural network", "Designing a logo", "Writing a report title", "Cleaning fixes missing, duplicate and wrongly formatted data before analysis."]
  ] },
  ai: { title: "AI / ML Engineer", emoji: "🤖", qs: [
    ["What is overfitting?", "The model memorises training data and does poorly on new data", "The model is too simple to learn anything", "Training takes too long", "The data has too few columns", "An overfit model has low training error but high error on unseen data."],
    ["Which is a supervised learning task?", "Predicting house prices from labelled examples", "Grouping customers with no labels", "Finding unusual patterns without labels", "Compressing images", "Supervised learning uses inputs with known correct outputs."],
    ["Gradient descent is used to…", "Minimise the loss by updating weights", "Clean the dataset", "Split data into train and test", "Draw charts", "It moves the weights step by step in the direction that reduces the loss."],
    ["With highly imbalanced classes, which metric is more reliable than accuracy?", "F1-score", "Number of rows", "Training time", "Learning rate", "Accuracy can look high by always predicting the majority class; F1 balances precision and recall."],
    ["Why do we split data into train and test sets?", "To estimate performance on unseen data", "To make training faster", "To remove outliers", "To balance the classes", "The test set acts as new data the model has never seen."],
    ["Which layer type is commonly used for images?", "Convolutional layer", "Embedding table", "Dropout only", "Softmax only", "Convolutions detect local patterns such as edges and shapes."],
    ["In a transformer, attention lets the model…", "Weigh which parts of the input matter for each token", "Store the whole dataset", "Skip training", "Compress the vocabulary", "Attention scores how relevant each token is to every other token."],
    ["What is a 'prompt' for a large language model?", "The text instruction or context you give it", "Its training dataset", "Its output length limit", "A type of GPU", "The prompt is the input the model continues or answers."]
  ] },
  mobile: { title: "Mobile App Developer", emoji: "📱", qs: [
    ["In Flutter, the building blocks of the UI are called…", "Widgets", "Controllers", "Fragments", "Storyboards", "Everything in Flutter's UI is a widget."],
    ["Which Android option stores small key-value settings locally?", "SharedPreferences / DataStore", "Room joins", "Intents", "Gradle", "SharedPreferences (or DataStore) saves small pieces of data."],
    ["Which language is mainly used for new native iOS apps?", "Swift", "Kotlin", "Dart", "PHP", "Swift is Apple's modern language for iOS."],
    ["A 'responsive' layout…", "Adapts to different screen sizes", "Loads very fast", "Works offline", "Uses only one colour", "Responsive layouts rearrange themselves for phones, tablets and so on."],
    ["Which file declares an Android app's permissions and components?", "AndroidManifest.xml", "build.gradle only", "strings.xml", "proguard.txt", "The manifest tells the system what the app needs and contains."],
    ["REST APIs commonly return data as…", "JSON", "JPEG", "MP3", "EXE", "JSON is a light text format that apps parse easily."],
    ["Which is a cross-platform mobile framework?", "React Native", "Swift UI only", "Jetpack Compose only", "Xcode", "React Native and Flutter build for both Android and iOS."],
    ["What is the main benefit of caching data on the device?", "Faster loading and offline use", "Smaller screen", "Better battery drain", "Free server hosting", "Cached data is shown instantly and when there is no network."]
  ] },
  cyber: { title: "Cybersecurity Analyst", emoji: "🛡️", qs: [
    ["Best defence against SQL injection?", "Parameterised queries", "Longer passwords", "A bigger database", "Hiding the login page", "Parameters keep user input separate from SQL code."],
    ["HTTPS encrypts traffic using…", "TLS", "FTP", "SMTP", "ARP", "TLS encrypts data between browser and server."],
    ["Phishing is…", "Tricking people into giving sensitive information", "Scanning open ports", "A type of firewall", "Overloading a server", "Phishing uses fake messages or sites to steal credentials."],
    ["Which improves login security the most?", "Multi-factor authentication", "A shorter password", "Reusing one password", "Disabling logs", "A second factor stops attackers who only have the password."],
    ["XSS attacks…", "Inject malicious scripts into pages other users view", "Overwrite the BIOS", "Crack Wi-Fi keys", "Delete DNS records", "Cross-site scripting runs attacker JavaScript in victims' browsers."],
    ["What does a firewall do?", "Filters network traffic by rules", "Encrypts the hard disk", "Speeds up Wi-Fi", "Stores passwords", "Firewalls allow or block traffic based on rules."],
    ["How should passwords be stored?", "As salted slow hashes (bcrypt/Argon2)", "In plain text", "Encrypted with one shared key", "As MD5 without salt", "Slow salted hashes make stolen databases hard to crack."],
    ["The CIA triad stands for…", "Confidentiality, Integrity, Availability", "Control, Identity, Access", "Cryptography, Inspection, Audit", "Certificates, Interfaces, Authority", "The three core goals of information security."]
  ] },
  design: { title: "UI/UX Designer", emoji: "🎨", qs: [
    ["What is a wireframe?", "A low-fidelity layout sketch of a screen", "A finished visual design", "A coding framework", "A user survey", "Wireframes show structure before colours and images."],
    ["Which helps text stay readable for everyone?", "Enough colour contrast with the background", "Very light grey text", "Tiny fonts", "Moving backgrounds", "Accessible contrast ratios help low-vision users."],
    ["Usability testing aims to…", "Watch real users to find problems", "Make the design colourful", "Speed up the website", "Replace developers", "You learn where people struggle by observing them."],
    ["A persona is…", "A fictional user profile based on research", "A logo style", "A test script", "A colour palette", "Personas keep real user needs in focus."],
    ["Which is a popular UI design tool?", "Figma", "Excel", "Docker", "Postman", "Figma is a collaborative interface design tool."],
    ["Hick's Law says…", "More choices increase decision time", "Bigger buttons are always better", "Users read every word", "Colours affect speed only", "Fewer options usually make decisions faster."],
    ["A design system is…", "Shared components, tokens and guidelines", "A database", "A project plan", "A testing tool", "It keeps products consistent and speeds up design."],
    ["'Above the fold' means…", "Content visible without scrolling", "The footer", "Hidden menus", "Print layouts only", "The first screenful of a page."]
  ] },
  swe: { title: "Software Engineer (CS basics)", emoji: "💻", qs: [
    ["Time complexity of binary search?", "O(log n)", "O(n)", "O(n²)", "O(1)", "Each step halves the search range."],
    ["Which data structure follows LIFO?", "Stack", "Queue", "Linked list", "Tree", "Last in, first out: the last item pushed is popped first."],
    ["Which sort is divide-and-conquer with O(n log n) in all cases?", "Merge sort", "Bubble sort", "Insertion sort", "Selection sort", "Merge sort splits, sorts and merges."],
    ["A deadlock is when…", "Processes wait for each other forever", "A program runs too fast", "Memory is full", "A file is deleted", "Each process holds a resource the other needs."],
    ["Which OOP concept hides internal details?", "Encapsulation", "Polymorphism", "Recursion", "Compilation", "Encapsulation bundles data and exposes only what is needed."],
    ["Average lookup time in a hash table?", "O(1)", "O(n)", "O(log n)", "O(n log n)", "Hashing jumps straight to the bucket."],
    ["Which OSI layer is responsible for routing?", "Network layer", "Transport layer", "Physical layer", "Session layer", "The network layer (IP) routes packets between networks."],
    ["Git command to create and switch to a new branch?", "git checkout -b <name>", "git push -b", "git merge new", "git init -b", "'git switch -c' also does this."]
  ] },
  sql: { title: "SQL / Database Developer", emoji: "🗄️", qs: [
    ["Which command quickly removes all rows but keeps the table?", "TRUNCATE", "DROP", "ALTER", "SELECT", "TRUNCATE empties the table; DROP deletes it entirely."],
    ["A PRIMARY KEY guarantees…", "Unique and not NULL values", "Only NULL values", "Duplicate values", "Sorted values", "It uniquely identifies every row."],
    ["Which normal form removes partial dependencies?", "2NF", "1NF", "BCNF only", "4NF", "2NF requires full dependence on the whole key."],
    ["In ACID, the 'I' stands for…", "Isolation", "Integrity", "Indexing", "Inheritance", "Transactions run as if they were alone."],
    ["Which keyword sorts query results?", "ORDER BY", "GROUP BY", "SORT AS", "ARRANGE", "ORDER BY sorts ascending (default) or DESC."],
    ["An index mainly helps to…", "Speed up lookups", "Save disk space", "Encrypt data", "Delete duplicates", "Indexes let the database find rows without scanning everything."],
    ["Which JOIN returns only rows that match in both tables?", "INNER JOIN", "LEFT JOIN", "FULL JOIN", "CROSS JOIN", "INNER JOIN keeps matches only."],
    ["COUNT(*) returns…", "The number of rows", "The sum of a column", "The largest value", "The number of columns", "It counts rows, including those with NULLs."]
  ] },
  cloud: { title: "Cloud & DevOps Engineer", emoji: "☁️", qs: [
    ["Docker is mainly used to…", "Package apps with their dependencies in containers", "Design websites", "Write SQL", "Test networks", "Containers run the same everywhere."],
    ["CI/CD stands for…", "Continuous Integration / Continuous Delivery", "Code Inspection / Code Debugging", "Cloud Instance / Cloud Deployment", "Central Index / Central Data", "Automating build, test and release."],
    ["Which is an example of IaaS?", "Amazon EC2 virtual machines", "Gmail", "Google Docs", "Netflix", "IaaS rents virtual servers and networks."],
    ["Kubernetes is used to…", "Orchestrate containers", "Write code", "Store passwords", "Edit images", "It schedules, scales and heals containers."],
    ["Horizontal scaling means…", "Adding more machines or instances", "Upgrading one machine's CPU", "Removing servers", "Compressing files", "Scale out instead of scaling up."],
    ["A common Infrastructure-as-Code tool?", "Terraform", "Photoshop", "Notepad", "Zoom", "Terraform describes infrastructure in code files."],
    ["What does a load balancer do?", "Spreads traffic across servers", "Stores backups", "Encrypts the disk", "Compiles code", "It prevents one server from being overloaded."],
    ["Git is a…", "Distributed version control system", "Cloud provider", "Programming language", "Web browser", "Every clone holds the full history."]
  ] },
  qa: { title: "Software Tester (QA)", emoji: "🧪", qs: [
    ["Which testing checks individual functions or methods?", "Unit testing", "System testing", "Load testing", "Acceptance testing", "Unit tests cover the smallest testable parts."],
    ["A good bug report includes…", "Steps to reproduce, expected and actual result", "Only the word 'broken'", "The tester's opinion of the developer", "A screenshot of the desktop", "Developers must be able to repeat the bug."],
    ["Regression testing checks that…", "Old features still work after a change", "New features are fast", "The UI is pretty", "The code is short", "It catches bugs reintroduced by new changes."],
    ["Black-box testing means…", "Testing without knowing the internal code", "Testing only the code", "Testing in the dark", "Testing hardware", "Testers focus on inputs and outputs."],
    ["A test case is…", "Inputs, steps and an expected result", "A bug fix", "A project plan", "A user manual", "It defines exactly how to check one behaviour."],
    ["Smoke testing is…", "A quick check that the main functions work", "A deep security audit", "A stress test", "A code review", "It decides if a build is stable enough to test further."],
    ["Which tool automates browser tests?", "Selenium", "Photoshop", "Excel", "Figma", "Selenium drives real browsers with scripts."],
    ["UAT stands for…", "User Acceptance Testing", "Unit Automation Test", "Unified Agile Template", "Update And Test", "Real users confirm the software meets their needs."]
  ] },
  python: { title: "Python Developer", emoji: "🐍", qs: [
    ["What is type([]) in Python?", "list", "tuple", "dict", "set", "[] is an empty list."],
    ["Which keyword defines a function?", "def", "func", "function", "lambda only", "def name(): starts a function definition."],
    ["Which of these is immutable?", "tuple", "list", "dict", "set", "Tuples cannot be changed after creation."],
    ["What does len('hello') return?", "5", "4", "6", "'hello'", "len counts the characters."],
    ["How do you create a virtual environment?", "python -m venv env", "pip make env", "python --new env", "venv install", "venv isolates project packages."],
    ["What is [x*x for x in range(3)]?", "[0, 1, 4]", "[1, 4, 9]", "[0, 1, 2]", "[0, 2, 4]", "range(3) gives 0, 1, 2 which are squared."],
    ["What does __init__ do in a class?", "Initialises a new object", "Deletes an object", "Imports a module", "Prints the object", "It is the constructor called when an object is created."],
    ["Which library provides DataFrames?", "pandas", "flask", "pytest", "requests", "pandas is the standard table-handling library."]
  ] },
  java: { title: "Java Developer", emoji: "☕", qs: [
    ["JVM stands for…", "Java Virtual Machine", "Java Variable Method", "Joint Visual Module", "Java Version Manager", "The JVM runs compiled Java bytecode."],
    ["Which keyword stops a class from being inherited?", "final", "static", "abstract", "private", "A final class cannot be extended."],
    ["Default value of an int instance variable?", "0", "null", "1", "undefined", "Numeric fields default to 0."],
    ["Which collection does not allow duplicates?", "Set", "List", "ArrayList", "Queue", "A Set keeps only unique elements."],
    ["'static' means a member belongs to…", "The class, not an instance", "One object only", "The JVM only", "A thread", "Static members are shared by all objects."],
    ["Which is NOT a primitive type?", "String", "int", "boolean", "double", "String is a class (an object type)."],
    ["A Java class can implement…", "Multiple interfaces", "Only one interface", "No interfaces", "Only abstract classes", "Java allows many interfaces but one parent class."],
    ["Which construct handles exceptions?", "try-catch", "if-else", "for-each", "switch only", "try runs the code; catch handles the error."]
  ] },
  apt: { title: "Aptitude & HR (any job)", emoji: "🎯", qs: [
    ["A 120 m train passes a pole in 6 seconds. Its speed is…", "20 m/s", "12 m/s", "30 m/s", "72 m/s", "Speed = distance ÷ time = 120 ÷ 6."],
    ["What is 20% of 250?", "50", "25", "40", "20", "250 × 0.20 = 50."],
    ["Next number: 2, 6, 12, 20, ?", "30", "28", "32", "26", "The gaps grow by 2: +4, +6, +8, +10."],
    ["Best way to answer 'Tell me about yourself'?", "A short summary: background, skills and goal for this role", "Your full life story", "'Nothing special'", "Read your resume word for word", "Keep it about 1 minute and relevant to the job."],
    ["You disagree with a teammate. Best first step?", "Listen, then discuss the facts calmly", "Ignore them", "Complain to everyone", "Do it your way silently", "Good teamwork starts with understanding each other."],
    ["Average of 10, 20 and 30?", "20", "15", "25", "60", "(10+20+30) ÷ 3 = 20."],
    ["A good answer about your weakness should…", "Show self-awareness and how you are improving", "Say you have none", "Name a skill the job needs most", "Blame others", "Honesty plus a plan to improve."],
    ["If 3 pens cost ₹15, 7 pens cost…", "₹35", "₹30", "₹45", "₹21", "One pen is ₹5, so 7 pens are ₹35."]
  ] }
};
const MCQ_ORDER = ["swe", "web", "python", "java", "sql", "data", "ai", "mobile", "cloud", "cyber", "qa", "design", "apt"];

const SEED_NOTES = [
  { id: "n1", title: "Big-O cheat sheet", subject: "Data Structures", semester: "3", author: "TEXO starter", rating: 5, saved: false, own: false,
    body: "O(1) constant – array index, hash lookup.\nO(log n) – binary search, balanced BST.\nO(n) – single loop, linear search.\nO(n log n) – merge sort, heap sort.\nO(n^2) – nested loops, bubble sort.\nTip: drop constants and lower-order terms; compare growth, not exact time." },
  { id: "n2", title: "Normalisation in 5 minutes", subject: "DBMS", semester: "4", author: "TEXO starter", rating: 4, saved: false, own: false,
    body: "1NF: atomic values, no repeating groups.\n2NF: 1NF + no partial dependency on a composite key.\n3NF: 2NF + no transitive dependency.\nBCNF: every determinant is a candidate key.\nMemory trick: 'the key, the whole key, and nothing but the key'." },
  { id: "n3", title: "OSI vs TCP/IP layers", subject: "Computer Networks", semester: "5", author: "TEXO starter", rating: 4, saved: false, own: false,
    body: "OSI: Physical, Data link, Network, Transport, Session, Presentation, Application.\nTCP/IP: Link, Internet, Transport, Application.\nIP lives at Network/Internet; TCP/UDP at Transport; HTTP/DNS at Application." },
  { id: "n4", title: "Newton's laws – quick revision", subject: "Physics", semester: "1", author: "TEXO starter", rating: 5, saved: false, own: false,
    body: "1st: an object stays at rest or in uniform motion unless a net force acts (inertia).\n2nd: F = m·a.\n3rd: every action has an equal and opposite reaction.\nCommon mistake: action and reaction act on DIFFERENT bodies." },
  { id: "n5", title: "Derivative rules", subject: "Mathematics", semester: "1", author: "TEXO starter", rating: 4, saved: false, own: false,
    body: "Power: d/dx xⁿ = n·xⁿ⁻¹.\nProduct: (uv)' = u'v + uv'.\nQuotient: (u/v)' = (u'v − uv') / v².\nChain: d/dx f(g(x)) = f'(g(x))·g'(x).\nd/dx sin x = cos x, d/dx eˣ = eˣ, d/dx ln x = 1/x." }
];

/* Colleges and universities for the "College" boxes (autocomplete). This is a starter list of well-known institutions,
 * not every college in India: students can always type any name that is missing. */
const COLLEGES = [
  // IITs
  "IIT Bombay, Mumbai", "IIT Delhi, New Delhi", "IIT Madras, Chennai", "IIT Kanpur", "IIT Kharagpur", "IIT Roorkee", "IIT Guwahati", "IIT Hyderabad", "IIT Indore",
  "IIT Bhubaneswar", "IIT Gandhinagar", "IIT Jodhpur", "IIT Patna", "IIT Ropar", "IIT Mandi", "IIT (BHU) Varanasi", "IIT Palakkad", "IIT Tirupati", "IIT (ISM) Dhanbad",
  "IIT Bhilai", "IIT Goa", "IIT Jammu", "IIT Dharwad",
  // NITs
  "NIT Tiruchirappalli (Trichy)", "NIT Warangal", "NITK Surathkal", "NIT Calicut", "NIT Rourkela", "MNNIT Allahabad (Prayagraj)", "MNIT Jaipur", "VNIT Nagpur", "MANIT Bhopal",
  "SVNIT Surat", "NIT Kurukshetra", "NIT Durgapur", "NIT Jamshedpur", "NIT Silchar", "NIT Hamirpur", "NIT Jalandhar", "NIT Srinagar", "NIT Patna", "NIT Raipur", "NIT Agartala",
  "NIT Meghalaya", "NIT Manipur", "NIT Nagaland", "NIT Mizoram", "NIT Arunachal Pradesh", "NIT Sikkim", "NIT Goa", "NIT Puducherry", "NIT Delhi", "NIT Uttarakhand", "NIT Andhra Pradesh",
  // IIITs and other central institutes
  "IIIT Hyderabad", "IIIT Bangalore", "IIIT Delhi", "IIIT Allahabad", "ABV-IIITM Gwalior", "IIITDM Jabalpur", "IIITDM Kancheepuram", "IIIT Kottayam", "IIIT Vadodara", "IIIT Sri City",
  "IIIT Guwahati", "IIIT Kalyani", "IIIT Lucknow", "IIIT Nagpur", "IIIT Pune", "IIIT Ranchi", "IIIT Surat", "IIIT Tiruchirappalli", "IIIT Una", "IIIT Dharwad", "IIIT Kota",
  "IIIT Sonepat", "IIIT Bhagalpur", "IIIT Bhopal", "IIITDM Kurnool", "IISc Bangalore", "IISER Pune", "IISER Kolkata", "IISER Bhopal", "IISER Mohali", "IISER Thiruvananthapuram",
  "BITS Pilani", "BITS Pilani, Goa Campus", "BITS Pilani, Hyderabad Campus", "Delhi Technological University (DTU)", "Netaji Subhas University of Technology (NSUT), Delhi",
  "Indraprastha Institute of Information Technology", "Punjab Engineering College, Chandigarh", "Thapar Institute of Engineering and Technology, Patiala", "Jadavpur University, Kolkata",
  "IIEST Shibpur", "Birla Institute of Technology, Mesra", "Institute of Chemical Technology, Mumbai", "COEP Technological University, Pune", "VJTI Mumbai", "SPIT Mumbai",
  // Tamil Nadu universities
  "Anna University, Chennai", "University of Madras, Chennai", "Bharathiar University, Coimbatore", "Bharathidasan University, Tiruchirappalli", "Madurai Kamaraj University",
  "Alagappa University, Karaikudi", "Manonmaniam Sundaranar University, Tirunelveli", "Periyar University, Salem", "Thiruvalluvar University, Vellore", "Tamil Nadu Agricultural University, Coimbatore",
  "Mother Teresa Women's University, Kodaikanal", "Annamalai University, Chidambaram", "Tamil University, Thanjavur", "Anna University Regional Campus, Coimbatore",
  "Anna University Regional Campus, Madurai", "Anna University Regional Campus, Tirunelveli", "Anna University: College of Engineering, Guindy (CEG)", "Anna University: Madras Institute of Technology (MIT), Chromepet",
  "Anna University: School of Architecture and Planning", "Alagappa Chettiar Government College of Engineering and Technology, Karaikudi", "Government College of Technology, Coimbatore",
  "Government College of Engineering, Salem", "Government College of Engineering, Tirunelveli", "Government College of Engineering, Bargur", "Government College of Engineering, Thanjavur",
  // Tamil Nadu private universities and deemed universities
  "VIT Vellore", "VIT Chennai", "SRM Institute of Science and Technology, Kattankulathur", "SRM Institute of Science and Technology, Ramapuram", "SRM Institute of Science and Technology, Vadapalani",
  "SRM Institute of Science and Technology, Tiruchirappalli", "SASTRA Deemed University, Thanjavur", "Amrita Vishwa Vidyapeetham, Coimbatore", "Kalasalingam Academy of Research and Education, Krishnankoil",
  "Karunya Institute of Technology and Sciences, Coimbatore", "Sathyabama Institute of Science and Technology, Chennai", "Hindustan Institute of Technology and Science, Chennai",
  "B.S. Abdur Rahman Crescent Institute of Science and Technology, Chennai", "Saveetha Institute of Medical and Technical Sciences, Chennai", "Vel Tech Rangarajan Dr. Sagunthala R&D Institute, Chennai",
  "VELS Institute of Science, Technology and Advanced Studies, Chennai", "Bharath Institute of Higher Education and Research, Chennai", "Chennai Institute of Technology",
  "Sri Ramachandra Institute of Higher Education and Research, Chennai", "Meenakshi Academy of Higher Education and Research, Chennai", "PSG Institute of Technology and Applied Research, Coimbatore",
  "Kumaraguru College of Technology, Coimbatore", "Avinashilingam Institute for Home Science and Higher Education for Women, Coimbatore", "Vinayaka Mission's Research Foundation, Salem",
  "Periyar Maniammai Institute of Science and Technology, Thanjavur", "Dr. M.G.R. Educational and Research Institute, Chennai", "Rajalakshmi Institute of Technology, Chennai",
  // Tamil Nadu engineering colleges: Coimbatore and Tiruppur
  "PSG College of Technology, Coimbatore", "Coimbatore Institute of Technology, Coimbatore", "Sri Eshwar College of Engineering, Coimbatore", "Sri Krishna College of Engineering and Technology, Coimbatore",
  "Sri Krishna College of Technology, Coimbatore", "Sri Ramakrishna Engineering College, Coimbatore", "Sri Ramakrishna Institute of Technology, Coimbatore", "Hindusthan College of Engineering and Technology, Coimbatore",
  "Hindusthan Institute of Technology, Coimbatore", "KPR Institute of Engineering and Technology, Coimbatore", "KPR College of Arts Science and Research, Coimbatore", "Bannari Amman Institute of Technology, Sathyamangalam",
  "Kongu Engineering College, Perundurai", "Dr. Mahalingam College of Engineering and Technology, Pollachi", "Dr. N.G.P. Institute of Technology, Coimbatore", "Dr. N.G.P. Arts and Science College, Coimbatore",
  "SNS College of Technology, Coimbatore", "SNS College of Engineering, Coimbatore", "Sri Shakthi Institute of Engineering and Technology, Coimbatore", "Park College of Engineering and Technology, Coimbatore",
  "Rathinam Technical Campus, Coimbatore", "Nehru Institute of Technology, Coimbatore", "Nehru College of Engineering and Research Centre, Thrissur", "Jansons Institute of Technology, Coimbatore",
  "Info Institute of Engineering, Coimbatore", "Tamilnadu College of Engineering, Coimbatore", "Adithya Institute of Technology, Coimbatore", "Akshaya College of Engineering and Technology, Coimbatore",
  "Karpagam College of Engineering, Coimbatore", "Karpagam Academy of Higher Education, Coimbatore", "Kathir College of Engineering, Coimbatore", "Sri Sai Ranganathan Engineering College, Coimbatore",
  "Sri Guru Institute of Technology, Coimbatore", "RVS College of Engineering and Technology, Coimbatore", "RVS Technical Campus, Coimbatore", "Easa College of Engineering and Technology, Coimbatore",
  "Angel College of Engineering and Technology, Tiruppur", "Velalar College of Engineering and Technology, Erode", "Erode Sengunthar Engineering College, Erode", "Nandha Engineering College, Erode",
  "Kongunadu College of Engineering and Technology, Tiruchirappalli", "Sona College of Technology, Salem", "Muthayammal Engineering College, Rasipuram", "K.S.R. College of Engineering, Tiruchengode",
  "K.S. Rangasamy College of Technology, Tiruchengode", "Paavai Engineering College, Namakkal", "Mahendra Engineering College, Namakkal", "Excel Engineering College, Namakkal", "Vivekanandha College of Engineering for Women, Tiruchengode",
  // Tamil Nadu engineering colleges: Chennai and nearby
  "SSN College of Engineering, Chennai", "Sri Sairam Engineering College, Chennai", "Rajalakshmi Engineering College, Chennai", "Saveetha Engineering College, Chennai", "Panimalar Engineering College, Chennai",
  "Easwari Engineering College, Chennai", "Loyola-ICAM College of Engineering and Technology, Chennai", "Meenakshi Sundararajan Engineering College, Chennai", "Velammal Engineering College, Chennai",
  "Velammal Institute of Technology, Chennai", "St. Joseph's College of Engineering, Chennai", "Jeppiaar Engineering College, Chennai", "Sri Venkateswara College of Engineering, Sriperumbudur",
  "Prince Shri Venkateshwara Padmavathy Engineering College, Chennai", "Agni College of Technology, Chennai", "Dhanalakshmi Srinivasan Engineering College, Perambalur", "R.M.K. Engineering College, Kavaraipettai",
  "R.M.D. Engineering College, Kavaraipettai", "R.M.K. College of Engineering and Technology, Puduvoyal", "Sri Muthukumaran Institute of Technology, Chennai", "Sri Sai Ram Institute of Technology, Chennai",
  "S.A. Engineering College, Chennai", "Misrimal Navajee Munoth Jain Engineering College, Chennai", "Dr. Ambedkar Institute of Technology, Chennai", "Tagore Engineering College, Chennai", "Prathyusha Engineering College, Thiruvallur",
  "Vel Tech Multi Tech Dr. Rangarajan Dr. Sakunthala Engineering College, Chennai", "Adhi College of Engineering and Technology, Kancheepuram", "Anand Institute of Higher Technology, Chennai", "Apollo Engineering College, Chennai",
  "Sree Sastha Institute of Engineering and Technology, Chennai", "T.J.S. Engineering College, Gummidipoondi", "Thangavelu Engineering College, Chennai", "Mohamed Sathak Engineering College, Kilakarai",
  "Mohamed Sathak A.J. College of Engineering, Chennai", "Dhaanish Ahmed College of Engineering, Chennai", "C. Abdul Hakeem College of Engineering and Technology, Vellore", "Priyadarshini Engineering College, Vaniyambadi",
  // Tamil Nadu engineering colleges: Madurai, Tirunelveli, Tiruchirappalli, Thanjavur and the south
  "Thiagarajar College of Engineering, Madurai", "Mepco Schlenk Engineering College, Sivakasi", "National Engineering College, Kovilpatti", "K.L.N. College of Engineering, Madurai", "Sethu Institute of Technology, Kariapatti",
  "Latha Mathavan Engineering College, Madurai", "Vickram College of Engineering, Sivaganga", "Syed Ammal Engineering College, Ramanathapuram", "PSNA College of Engineering and Technology, Dindigul",
  "Anna University: University College of Engineering, Dindigul", "Chettinad College of Engineering and Technology, Karur", "M. Kumarasamy College of Engineering, Karur", "Sri Krishna Engineering College, Karur",
  "J.J. College of Engineering and Technology, Tiruchirappalli", "Saranathan College of Engineering, Tiruchirappalli", "Anjalai Ammal Mahalingam Engineering College, Thiruvarur", "Er. Perumal Manimekalai College of Engineering, Hosur",
  "St. Xavier's Catholic College of Engineering, Nagercoil", "Noorul Islam Centre for Higher Education, Kumaracoil", "Arunachala College of Engineering for Women, Nagercoil", "Francis Xavier Engineering College, Tirunelveli",
  "Sardar Raja College of Engineering, Tirunelveli", "Ponjesly College of Engineering, Nagercoil", "Udaya School of Engineering, Nagercoil", "Rohini College of Engineering and Technology, Kanyakumari",
  // Arts and science colleges (Tamil Nadu)
  "Loyola College, Chennai", "Madras Christian College, Chennai", "Presidency College, Chennai", "Stella Maris College, Chennai", "Ethiraj College for Women, Chennai", "Women's Christian College, Chennai",
  "D.G. Vaishnav College, Chennai", "Quaid-E-Millath Government College for Women, Chennai", "PSG College of Arts and Science, Coimbatore", "Government Arts College, Coimbatore", "Nirmala College for Women, Coimbatore",
  "St. Joseph's College, Tiruchirappalli", "Bishop Heber College, Tiruchirappalli", "Jamal Mohamed College, Tiruchirappalli", "National College, Tiruchirappalli", "The American College, Madurai", "Lady Doak College, Madurai",
  "Fatima College, Madurai", "Thiagarajar College, Madurai", "Voorhees College, Vellore", "Auxilium College, Vellore",
  // Other states: technical universities and state universities
  "Delhi University", "Jawaharlal Nehru University, New Delhi", "Jamia Millia Islamia, New Delhi", "Aligarh Muslim University", "Banaras Hindu University, Varanasi", "University of Hyderabad", "University of Delhi: St. Stephen's College",
  "University of Delhi: Hindu College", "University of Delhi: Miranda House", "University of Delhi: Shri Ram College of Commerce", "University of Delhi: Hansraj College", "University of Calcutta", "University of Mumbai",
  "Savitribai Phule Pune University", "Osmania University, Hyderabad", "JNTU Hyderabad", "JNTU Kakinada", "JNTU Anantapur", "Andhra University, Visakhapatnam", "Visvesvaraya Technological University (VTU), Belagavi",
  "University of Mysore", "Bangalore University", "University of Kerala, Thiruvananthapuram", "APJ Abdul Kalam Technological University (KTU), Thiruvananthapuram", "Cochin University of Science and Technology (CUSAT), Kochi",
  "Mahatma Gandhi University, Kottayam", "University of Calicut", "Gujarat Technological University, Ahmedabad", "Rajasthan Technical University, Kota", "Dr. A.P.J. Abdul Kalam Technical University (AKTU), Lucknow",
  "Maharshi Dayanand University, Rohtak", "Panjab University, Chandigarh", "Guru Nanak Dev University, Amritsar", "Savitribai Phule Pune University: Fergusson College", "Rashtrasant Tukadoji Maharaj Nagpur University",
  "Dr. Babasaheb Ambedkar Technological University, Lonere", "Maulana Abul Kalam Azad University of Technology, Kolkata", "Biju Patnaik University of Technology, Rourkela", "Gauhati University", "Pondicherry University",
  // Private universities and well-known institutes in other states
  "Manipal Institute of Technology, Manipal", "Manipal University Jaipur", "Amity University, Noida", "Amity University, Mumbai", "Lovely Professional University, Phagwara", "Chandigarh University, Mohali", "Chitkara University, Rajpura",
  "Thapar University: Patiala", "Shiv Nadar University, Greater Noida", "Ashoka University, Sonipat", "Bennett University, Greater Noida", "Galgotias University, Greater Noida", "SRM University, Delhi-NCR, Sonepat",
  "SRM University, AP, Amaravati", "KIIT University, Bhubaneswar", "SOA (Siksha 'O' Anusandhan), Bhubaneswar", "Symbiosis International University, Pune", "MIT World Peace University, Pune", "Vishwakarma Institute of Technology, Pune",
  "Pune Institute of Computer Technology, Pune", "Cummins College of Engineering for Women, Pune", "MIT Academy of Engineering, Pune", "D.J. Sanghvi College of Engineering, Mumbai", "K.J. Somaiya College of Engineering, Mumbai",
  "NMIMS, Mumbai", "RV College of Engineering, Bengaluru", "BMS College of Engineering, Bengaluru", "PES University, Bengaluru", "M.S. Ramaiah Institute of Technology, Bengaluru", "Christ University, Bengaluru",
  "Dayananda Sagar College of Engineering, Bengaluru", "Bangalore Institute of Technology, Bengaluru", "Siddaganga Institute of Technology, Tumakuru", "JSS Science and Technology University, Mysuru", "KLE Technological University, Hubballi",
  "Jain University, Bengaluru", "Reva University, Bengaluru", "Presidency University, Bengaluru", "Nirma University, Ahmedabad", "DA-IICT, Gandhinagar", "Pandit Deendayal Energy University, Gandhinagar", "Charusat, Changa",
  "CBIT Hyderabad", "Vasavi College of Engineering, Hyderabad", "VNR VJIET, Hyderabad", "Gokaraju Rangaraju Institute of Engineering and Technology, Hyderabad", "Mahindra University, Hyderabad", "Sreenidhi Institute of Science and Technology, Hyderabad",
  "Koneru Lakshmaiah Education Foundation (KL University), Guntur", "GITAM University, Visakhapatnam", "Vignan's University, Guntur", "Amrita Vishwa Vidyapeetham, Kollam (Amritapuri)", "Amrita Vishwa Vidyapeetham, Bengaluru",
  "Amrita Vishwa Vidyapeetham, Kochi", "College of Engineering Trivandrum", "Government Engineering College, Thrissur", "Rajagiri School of Engineering and Technology, Kochi", "TKM College of Engineering, Kollam",
  "Model Engineering College, Thrikkakara", "National Institute of Technology Karnataka", "College of Engineering Pune (COEP)", "Veermata Jijabai Technological Institute (VJTI)", "Harcourt Butler Technical University, Kanpur",
  "Motilal Nehru National Institute of Technology", "Bundelkhand Institute of Engineering and Technology, Jhansi", "Madan Mohan Malaviya University of Technology, Gorakhpur", "Jaypee Institute of Information Technology, Noida",
  "Jaypee University of Information Technology, Solan", "Graphic Era University, Dehradun", "UPES, Dehradun", "Birla Institute of Applied Sciences, Bhimtal", "Other college (type your own)"
];

const DEMO_SUBJECTS = [
  { name: "Data Structures", type: "End semester", examOffset: 12, difficulty: 3, topics: ["Arrays and linked lists", "Stacks and queues", "Trees and BST", "Heaps", "Graphs (BFS, DFS)", "Hashing", "Sorting algorithms"] },
  { name: "DBMS", type: "Internal / CAT", examOffset: 5, difficulty: 2, topics: ["ER model", "Relational algebra", "SQL queries and joins", "Normalisation (1NF–BCNF)"] },
  { name: "Computer Networks", type: "End semester", examOffset: 21, difficulty: 2, topics: ["OSI and TCP/IP", "Data link layer", "IP addressing and subnetting", "Routing", "TCP and UDP", "DNS and HTTP"] }
];

/* ---------- School mode content ---------- */
const BOARDS = ["CBSE", "ICSE", "ISC", "Tamil Nadu State Board", "Kerala State Board", "Karnataka State Board (KSEAB)", "Andhra Pradesh State Board", "Telangana State Board", "Maharashtra State Board",
  "Uttar Pradesh Board", "Gujarat State Board", "West Bengal Board", "Rajasthan Board", "Punjab State Board", "Haryana Board (HBSE)", "Bihar Board", "Odisha Board", "NIOS", "IB (International Baccalaureate)", "Cambridge (IGCSE / A Level)", "Other"];
const STREAMS = ["Not applicable (Class 6–10)", "Science (PCM)", "Science (PCB)", "Science (PCMB)", "Commerce", "Arts / Humanities"];

const SCHOOL_ROADMAPS = {
  explore: { for: "school", title: "Not sure yet? Explore careers", emoji: "🧭", steps: [
    { t: "Know your interests and strengths", d: "List the subjects you enjoy, what you do in your free time, and what teachers say you are good at.", hrs: 3, link: "https://www.khanacademy.org/college-careers-more" },
    { t: "Learn the streams after Class 10", d: "Science, Commerce, Arts, polytechnic and ITI — and the careers each one leads to.", hrs: 5, link: "https://ncert.nic.in" },
    { t: "Talk to people", d: "Ask seniors, teachers and family friends about their work: what they like, what is hard, how they got there.", hrs: 4, link: "https://www.khanacademy.org/college-careers-more" },
    { t: "Try small projects", d: "Build a tiny website, design a poster, write a story, run a science experiment — see what you enjoy doing.", hrs: 15, link: "https://scratch.mit.edu" },
    { t: "Build skills every career needs", d: "Clear English, basic computer skills, maths, teamwork and confident speaking.", hrs: 40, link: "https://www.khanacademy.org" },
    { t: "Shortlist 3 careers and make a plan", d: "For each: which exams, which courses, which subjects to focus on from now.", hrs: 5, link: "https://ncert.nic.in" }
  ] },
  jee: { for: "school", title: "Engineering (JEE / TNEA / state CETs)", emoji: "🏗️", steps: [
    { t: "Strong Class 9–10 foundation", d: "Master NCERT maths and science: algebra, geometry, mechanics, electricity, chemical reactions.", hrs: 60, link: "https://ncert.nic.in/textbook.php" },
    { t: "Understand the exams", d: "JEE Main, JEE Advanced, BITSAT, VITEEE, SRMJEEE and your state counselling (for example TNEA).", hrs: 5, link: "https://jeemain.nta.ac.in/" },
    { t: "Class 11–12 Physics, Chemistry, Maths", d: "NCERT first, then one good reference book per subject.", hrs: 250, link: "https://www.khanacademy.org/science/physics" },
    { t: "Practice and previous-year questions", d: "Solve topic-wise questions daily and keep an error notebook.", hrs: 200, link: "https://nta.ac.in" },
    { t: "Mock tests and analysis", d: "Full-length timed tests, then study every mistake.", hrs: 80, link: "https://jeemain.nta.ac.in/" },
    { t: "Counselling and branch choice", d: "Learn the counselling process, cut-offs and how to choose a college and branch.", hrs: 10, link: "https://josaa.nic.in/" }
  ] },
  neet: { for: "school", title: "Medicine (NEET)", emoji: "🩺", steps: [
    { t: "NCERT Biology foundation", d: "Read NCERT Biology line by line — most NEET questions come from it.", hrs: 80, link: "https://ncert.nic.in/textbook.php" },
    { t: "Physics and Chemistry basics", d: "Concepts and numericals from Class 9–12 NCERT.", hrs: 120, link: "https://www.khanacademy.org/science" },
    { t: "Understand the NEET pattern and syllabus", d: "Marking scheme, negative marking, syllabus and important chapters.", hrs: 5, link: "https://neet.nta.nic.in/" },
    { t: "Previous-year questions and topic tests", d: "Practise by chapter, then by full subject.", hrs: 200, link: "https://neet.nta.nic.in/" },
    { t: "Mock tests", d: "Timed full papers; improve speed and accuracy.", hrs: 80, link: "https://neet.nta.nic.in/" },
    { t: "Counselling and backup options", d: "MCC and state counselling; plan B courses such as BDS, nursing, allied health, agriculture and veterinary.", hrs: 10, link: "https://mcc.nic.in/" }
  ] },
  commerce: { for: "school", title: "Commerce, CA & Business", emoji: "💼", steps: [
    { t: "Class 11–12 Accountancy, Business Studies, Economics", d: "Build strong basics — journal entries, ledgers, balance sheets, demand and supply.", hrs: 200, link: "https://ncert.nic.in/textbook.php" },
    { t: "Maths and Excel basics", d: "Percentages, ratios, interest, and spreadsheets for everyday finance.", hrs: 40, link: "https://support.microsoft.com/excel" },
    { t: "Know your paths", d: "B.Com, BBA, CA, CS, CMA, CFA — what each one takes and where it leads.", hrs: 5, link: "https://www.icai.org/" },
    { t: "CA Foundation preparation", d: "Accounting, business law, quantitative aptitude and economics.", hrs: 150, link: "https://www.icai.org/" },
    { t: "CUET and college admissions", d: "Entrance exam, application dates and college shortlisting.", hrs: 20, link: "https://cuet.nta.nic.in/" },
    { t: "Money and markets awareness", d: "Banking, savings, insurance and how the stock market works — read, don't trade.", hrs: 20, link: "https://www.sebi.gov.in/" }
  ] },
  law: { for: "school", title: "Law (CLAT)", emoji: "⚖️", steps: [
    { t: "Build a daily reading habit", d: "Newspaper editorials and a book every month — reading speed and understanding matter most.", hrs: 150, link: "https://consortiumofnlus.ac.in/" },
    { t: "English and grammar", d: "Vocabulary, comprehension, sentence correction.", hrs: 60, link: "https://consortiumofnlus.ac.in/" },
    { t: "Legal aptitude and logical reasoning", d: "Principles-and-facts questions, arguments, analogies.", hrs: 80, link: "https://consortiumofnlus.ac.in/" },
    { t: "Current affairs and general knowledge", d: "Follow national and international news every day.", hrs: 100, link: "https://consortiumofnlus.ac.in/" },
    { t: "Quantitative basics", d: "Basic maths and data interpretation.", hrs: 40, link: "https://www.khanacademy.org/math" },
    { t: "CLAT mocks and colleges", d: "Timed mocks; learn about the National Law Universities.", hrs: 80, link: "https://consortiumofnlus.ac.in/" }
  ] },
  defence: { for: "school", title: "Defence (NDA and other forces)", emoji: "🎖️", steps: [
    { t: "Class 11–12 Maths and general ability", d: "NDA tests mathematics and general ability — cover the syllabus early.", hrs: 250, link: "https://upsc.gov.in/" },
    { t: "Physical fitness", d: "Running, push-ups, pull-ups and sports — build a routine now.", hrs: 200, link: "https://joinindianarmy.nic.in/" },
    { t: "English and general knowledge", d: "Grammar, vocabulary, current affairs, history and geography.", hrs: 80, link: "https://upsc.gov.in/" },
    { t: "NDA pattern and previous papers", d: "Understand the exam, then practise past papers.", hrs: 100, link: "https://upsc.gov.in/" },
    { t: "SSB interview preparation", d: "Personality, group tasks and confidence — start building these early.", hrs: 60, link: "https://joinindianarmy.nic.in/" },
    { t: "Medical standards and other entries", d: "Eyesight and fitness rules; other routes such as CDS, TES and the Navy and Air Force.", hrs: 10, link: "https://joinindianarmy.nic.in/" }
  ] },
  civils: { for: "school", title: "Civil Services foundation (UPSC)", emoji: "🏛️", steps: [
    { t: "Read NCERT Class 6–12", d: "History, geography, polity and economics NCERTs build the base.", hrs: 150, link: "https://ncert.nic.in/textbook.php" },
    { t: "Read the newspaper daily", d: "Understand news, not just headlines.", hrs: 100, link: "https://upsc.gov.in/" },
    { t: "Writing and essay practice", d: "Write a short essay every week.", hrs: 60, link: "https://upsc.gov.in/" },
    { t: "Understand the UPSC stages", d: "Prelims, Mains and Interview — and the age and degree rules.", hrs: 5, link: "https://upsc.gov.in/" },
    { t: "Choose a degree you enjoy", d: "UPSC accepts any graduation — pick a subject you can score in.", hrs: 5, link: "https://upsc.gov.in/" },
    { t: "Ethics and current affairs", d: "Build opinions with reasons and examples.", hrs: 80, link: "https://upsc.gov.in/" }
  ] },
  arch: { for: "school", title: "Design & Architecture (NATA / UCEED / NID)", emoji: "🎨", steps: [
    { t: "Drawing and observation practice", d: "Sketch everyday objects, perspective, shading and colour.", hrs: 150, link: "https://www.nata.in/" },
    { t: "Maths and aptitude", d: "Geometry, reasoning and spatial thinking (needed for NATA).", hrs: 60, link: "https://www.nata.in/" },
    { t: "Design thinking basics", d: "Notice problems around you and sketch solutions.", hrs: 30, link: "https://www.behance.net" },
    { t: "Build a small portfolio", d: "Ten of your best sketches, posters or models.", hrs: 80, link: "https://www.behance.net" },
    { t: "Know the exams", d: "NATA, JEE Paper 2, UCEED, NID DAT — dates and patterns.", hrs: 5, link: "https://www.nata.in/" },
    { t: "Mock tests", d: "Timed drawing and aptitude practice.", hrs: 40, link: "https://www.nata.in/" }
  ] },
  tech: { for: "school", title: "Coding & Tech (start in school)", emoji: "💻", steps: [
    { t: "Block coding with Scratch", d: "Make games and animations; learn loops, conditions and variables.", hrs: 20, link: "https://scratch.mit.edu" },
    { t: "Python basics", d: "Variables, loops, functions — solve small puzzles.", hrs: 40, link: "https://docs.python.org/3/tutorial/" },
    { t: "HTML and CSS: make a website", d: "A personal page about your school or hobby.", hrs: 30, link: "https://developer.mozilla.org/en-US/docs/Learn" },
    { t: "Logic and problem solving", d: "Puzzles, patterns and coding challenges.", hrs: 40, link: "https://code.org" },
    { t: "Mini projects and GitHub", d: "Build three small projects and publish them.", hrs: 40, link: "https://docs.github.com/en/get-started" },
    { t: "Olympiads and hackathons", d: "Informatics and science olympiads, and school hackathons.", hrs: 20, link: "https://olympiads.hbcse.tifr.res.in/" }
  ] }
};

/* School subject quizzes: [question, CORRECT, wrong, wrong, wrong, explanation, class band] — bands "6-8", "9-10", "11-12" */
const SCHOOL_BANK = {
  s_maths: { school: true, title: "Mathematics", emoji: "➗", qs: [
    ["What is 3/4 + 1/4?", "1", "4/8", "3/16", "1/2", "The denominators match, so add the numerators: 3 + 1 = 4, and 4/4 = 1.", "6-8"],
    ["The perimeter of a square with side 5 cm is…", "20 cm", "25 cm", "10 cm", "15 cm", "Perimeter of a square = 4 × side = 4 × 5.", "6-8"],
    ["Which of these is a prime number?", "17", "15", "21", "27", "17 has exactly two factors: 1 and 17.", "6-8"],
    ["The roots of x² − 5x + 6 = 0 are…", "2 and 3", "−2 and −3", "1 and 6", "−1 and 6", "Factorise: (x − 2)(x − 3) = 0.", "9-10"],
    ["In a right triangle with perpendicular sides 3 cm and 4 cm, the hypotenuse is…", "5 cm", "7 cm", "6 cm", "12 cm", "Pythagoras: 3² + 4² = 25, and √25 = 5.", "9-10"],
    ["The sum of the first n natural numbers is…", "n(n + 1)/2", "n²", "n(n − 1)/2", "2n + 1", "Pair the first and last terms: each pair adds up to n + 1.", "9-10"],
    ["The value of sin 30° is…", "1/2", "√3/2", "1", "0", "A standard trigonometric value to remember.", "9-10"],
    ["d/dx (x²) =", "2x", "x", "x²", "2", "Power rule: bring down the power and reduce it by one.", "11-12"],
    ["The value of log₁₀ 100 is…", "2", "10", "1", "100", "10² = 100, so the logarithm is 2.", "11-12"],
    ["The determinant of the 2 × 2 identity matrix is…", "1", "0", "2", "−1", "det = (1 × 1) − (0 × 0) = 1.", "11-12"]
  ] },
  s_phy: { school: true, title: "Physics", emoji: "⚛️", qs: [
    ["Which unit measures force?", "Newton", "Joule", "Watt", "Pascal", "Force is measured in newtons (N).", "6-8"],
    ["Light travels fastest in…", "Vacuum", "Water", "Glass", "Oil", "Light speed is highest in vacuum (about 3 × 10⁸ m/s).", "6-8"],
    ["Which instrument measures electric current?", "Ammeter", "Voltmeter", "Thermometer", "Barometer", "An ammeter is connected in series to measure current.", "6-8"],
    ["A body keeps moving in a straight line at constant speed unless a force acts. This is Newton's…", "First law", "Second law", "Third law", "Law of gravitation", "The law of inertia.", "9-10"],
    ["The SI unit of electric resistance is…", "Ohm", "Ampere", "Volt", "Watt", "Resistance R = V / I, measured in ohms (Ω).", "9-10"],
    ["A concave mirror forms a real image when the object is…", "Beyond the focus", "Between the pole and the focus", "At the pole", "Never", "Inside the focus it gives a virtual, enlarged image instead.", "9-10"],
    ["The kinetic energy of a body of mass m and speed v is…", "½mv²", "mv", "mv²", "½mv", "KE = ½mv².", "9-10"],
    ["The dimensional formula of work is…", "ML²T⁻²", "MLT⁻²", "ML²T⁻³", "MLT⁻¹", "Work = force × distance = (MLT⁻²) × L.", "11-12"],
    ["In a series circuit, which quantity is the same through every resistor?", "Current", "Voltage", "Resistance", "Power", "There is only one path, so the same current flows through all.", "11-12"],
    ["The photoelectric effect supports the…", "Particle nature of light", "Wave nature of light", "Speed of sound", "Law of gravitation", "Light behaves as photons that knock out electrons.", "11-12"]
  ] },
  s_chem: { school: true, title: "Chemistry", emoji: "🧪", qs: [
    ["The chemical symbol for sodium is…", "Na", "So", "S", "Sn", "Na comes from the Latin name 'natrium'.", "6-8"],
    ["Water is made of…", "Hydrogen and oxygen", "Hydrogen and nitrogen", "Oxygen and carbon", "Hydrogen and carbon", "H₂O: two hydrogen atoms and one oxygen atom.", "6-8"],
    ["Which of these is a mixture?", "Air", "Water", "Table salt", "Oxygen", "Air is a mixture of gases such as nitrogen and oxygen.", "6-8"],
    ["The pH of pure water at 25 °C is…", "7", "0", "14", "1", "Neutral substances have pH 7.", "9-10"],
    ["Rusting of iron is…", "An oxidation reaction", "A physical change", "A nuclear reaction", "A reduction only", "Iron reacts with oxygen and moisture to form iron oxide.", "9-10"],
    ["A neutral carbon atom (atomic number 6) has how many electrons?", "6", "12", "4", "8", "In a neutral atom, electrons = atomic number.", "9-10"],
    ["Which gas is released when zinc reacts with dilute hydrochloric acid?", "Hydrogen", "Oxygen", "Carbon dioxide", "Chlorine", "Zn + 2HCl → ZnCl₂ + H₂.", "9-10"],
    ["The IUPAC name of CH₃CH₂OH is…", "Ethanol", "Methanol", "Ethanal", "Propanol", "Two carbons plus an –OH group: ethanol.", "11-12"],
    ["In an exothermic reaction, heat is…", "Released", "Absorbed", "Unchanged", "Destroyed", "Exothermic reactions give out heat to the surroundings.", "11-12"],
    ["The shape of a methane (CH₄) molecule is…", "Tetrahedral", "Linear", "Planar triangular", "Pyramidal", "Four bond pairs around carbon give a tetrahedral shape.", "11-12"]
  ] },
  s_bio: { school: true, title: "Biology", emoji: "🧬", qs: [
    ["The basic unit of life is the…", "Cell", "Tissue", "Organ", "Atom", "All living things are made of cells.", "6-8"],
    ["Plants make their food by…", "Photosynthesis", "Respiration", "Digestion", "Transpiration", "Using sunlight, water and carbon dioxide to make glucose.", "6-8"],
    ["Which organ pumps blood around the body?", "Heart", "Liver", "Kidney", "Lungs", "The heart pumps blood through the blood vessels.", "6-8"],
    ["The powerhouse of the cell is the…", "Mitochondria", "Nucleus", "Ribosome", "Golgi body", "Mitochondria release energy from food.", "9-10"],
    ["Which blood cells fight infection?", "White blood cells", "Red blood cells", "Platelets", "Plasma", "White blood cells defend the body against germs.", "9-10"],
    ["The process by which a seed grows into a seedling is…", "Germination", "Pollination", "Fertilisation", "Transpiration", "A seed absorbs water and the embryo starts to grow.", "9-10"],
    ["Genes are made of…", "DNA", "Starch", "Fat", "Cellulose", "Genes are sections of DNA that carry instructions.", "9-10"],
    ["Which enzyme unwinds DNA during replication?", "Helicase", "Ligase", "Amylase", "Pepsin", "Helicase breaks the hydrogen bonds between the two strands.", "11-12"],
    ["ATP stands for…", "Adenosine triphosphate", "Amino triphosphate", "Adenine tripeptide", "Acetyl triphosphate", "ATP is the energy currency of the cell.", "11-12"],
    ["Which law says alleles separate during gamete formation?", "Law of segregation", "Law of dominance", "Law of independent assortment", "Law of use and disuse", "Mendel's law of segregation.", "11-12"]
  ] },
  s_soc: { school: true, title: "Social Science", emoji: "🌍", qs: [
    ["Who was the first Prime Minister of India?", "Jawaharlal Nehru", "Mahatma Gandhi", "Sardar Vallabhbhai Patel", "Dr. Rajendra Prasad", "Nehru served from 1947 to 1964.", "6-8"],
    ["The longest river flowing through India is the…", "Ganga", "Yamuna", "Godavari", "Narmada", "The Ganga (Ganges) is the longest river within India.", "6-8"],
    ["Which is the largest continent?", "Asia", "Africa", "Europe", "Australia", "Asia covers about 30% of Earth's land.", "6-8"],
    ["The Indian Constitution came into effect on…", "26 January 1950", "15 August 1947", "26 November 1949", "2 October 1950", "26 January is celebrated as Republic Day.", "9-10"],
    ["The Revolt of 1857 began at…", "Meerut", "Delhi", "Plassey", "Lucknow", "Sepoys at Meerut rose against the British in May 1857.", "9-10"],
    ["Which soil is best for growing cotton?", "Black soil", "Alluvial soil", "Laterite soil", "Desert soil", "Black (regur) soil holds moisture, ideal for cotton.", "9-10"],
    ["GDP stands for…", "Gross Domestic Product", "General Domestic Product", "Gross Development Plan", "Government Domestic Product", "The total value of goods and services produced in a country.", "9-10"],
    ["Fundamental Rights are in which part of the Constitution?", "Part III", "Part I", "Part IV", "Part V", "Part III (Articles 12–35).", "11-12"],
    ["The Tropic of Cancer passes through how many Indian states?", "8", "6", "10", "5", "Gujarat, Rajasthan, Madhya Pradesh, Chhattisgarh, Jharkhand, West Bengal, Tripura and Mizoram.", "11-12"],
    ["Who wrote 'The Wealth of Nations'?", "Adam Smith", "Karl Marx", "J. M. Keynes", "Amartya Sen", "Published in 1776, a founding book of economics.", "11-12"]
  ] },
  s_eng: { school: true, title: "English", emoji: "📖", qs: [
    ["Choose the correct plural of 'child'.", "Children", "Childs", "Childes", "Childrens", "'Child' has an irregular plural.", "6-8"],
    ["Which of these is a noun?", "Happiness", "Quickly", "Slowly", "Beautifully", "The others are adverbs.", "6-8"],
    ["She ___ to school every day.", "goes", "go", "going", "gone", "A singular subject takes 'goes' in the simple present.", "6-8"],
    ["Select the correct sentence.", "Neither of the boys was present.", "Neither of the boys were present.", "Neither of the boy was present.", "Neither the boys is present.", "'Neither' takes a singular verb in formal English.", "9-10"],
    ["The synonym of 'rapid' is…", "Quick", "Slow", "Weak", "Rare", "Rapid means fast.", "9-10"],
    ["The idiom 'a piece of cake' means…", "Something very easy", "A dessert", "A small gift", "A problem", "It describes a task that is very easy.", "9-10"],
    ["Identify the tense: 'They have finished the work.'", "Present perfect", "Simple past", "Present continuous", "Future perfect", "have + past participle = present perfect.", "9-10"],
    ["Which sentence uses the subjunctive correctly?", "If I were you, I would apologise.", "If I was you, I would apologise.", "If I am you, I will apologise.", "If I be you, I apologise.", "'Were' is used for unreal or hypothetical conditions.", "11-12"],
    ["A comparison using 'like' or 'as' is called a…", "Simile", "Metaphor", "Hyperbole", "Irony", "Example: 'as brave as a lion'.", "11-12"],
    ["The passive voice of 'The teacher praised the student' is…", "The student was praised by the teacher.", "The student is praised by the teacher.", "The teacher was praised by the student.", "The student had praised the teacher.", "Keep the tense (simple past) and swap subject and object.", "11-12"]
  ] },
  s_cs: { school: true, title: "Computer Science", emoji: "🖥️", qs: [
    ["Which device is used to type text?", "Keyboard", "Monitor", "Speaker", "Printer", "A keyboard is an input device.", "6-8"],
    ["The 'brain' of the computer is the…", "CPU", "Monitor", "Mouse", "Speaker", "The CPU processes instructions.", "6-8"],
    ["Which of these is software?", "Microsoft Word", "Keyboard", "Mouse", "Printer", "Software is a set of programs; the rest are hardware.", "6-8"],
    ["The binary form of decimal 5 is…", "101", "110", "011", "111", "5 = 4 + 1 = 101 in binary.", "9-10"],
    ["HTML is used to…", "Create web pages", "Browse the internet", "Edit photos", "Send email only", "HTML describes the structure of web pages.", "9-10"],
    ["Which of these is a loop keyword in Python?", "for", "if", "def", "import", "'for' repeats a block of code.", "9-10"],
    ["1 byte equals…", "8 bits", "4 bits", "16 bits", "10 bits", "A byte is a group of 8 bits.", "9-10"],
    ["Which data structure follows FIFO?", "Queue", "Stack", "Tree", "Graph", "First in, first out — like a line of people.", "11-12"],
    ["Which SQL command retrieves data?", "SELECT", "INSERT", "UPDATE", "DELETE", "SELECT reads rows from a table.", "11-12"],
    ["The time complexity of binary search is…", "O(log n)", "O(n)", "O(n²)", "O(1)", "Each step halves the search range.", "11-12"]
  ] },
  s_gk: { school: true, title: "Reasoning & General Knowledge", emoji: "🧠", qs: [
    ["Find the next number: 2, 4, 6, 8, ?", "10", "9", "12", "11", "The series goes up by 2.", "6-8"],
    ["Which is the national animal of India?", "Tiger", "Lion", "Elephant", "Peacock", "The Bengal tiger is India's national animal.", "6-8"],
    ["How many days are there in a leap year?", "366", "365", "364", "367", "February has 29 days in a leap year.", "6-8"],
    ["If A = 1 and B = 2, the code for 'CAB' is…", "3 1 2", "1 3 2", "3 2 1", "2 1 3", "C = 3, A = 1, B = 2.", "9-10"],
    ["Next in the series: 3, 9, 27, 81, ?", "243", "162", "324", "108", "Each number is multiplied by 3.", "9-10"],
    ["Who is known as the 'Missile Man of India'?", "A. P. J. Abdul Kalam", "C. V. Raman", "Vikram Sarabhai", "Homi Bhabha", "Dr. Kalam led India's missile programme.", "9-10"],
    ["A is B's sister and B is C's father. How is A related to C?", "Paternal aunt", "Mother", "Sister", "Grandmother", "A is the sister of C's father.", "9-10"],
    ["At 3:15, the angle between the hour and minute hands is…", "7.5°", "0°", "15°", "30°", "The hour hand has moved a quarter of the way past 3.", "11-12"],
    ["Which is the largest planet in the solar system?", "Jupiter", "Saturn", "Neptune", "Earth", "Jupiter is more than 11 times wider than Earth.", "11-12"],
    ["Find the odd one out: 8, 27, 64, 100, 125", "100", "27", "64", "125", "All the others are perfect cubes.", "11-12"]
  ] }
};
Object.assign(MCQ_BANK, SCHOOL_BANK);
const SCHOOL_ORDER = ["s_maths", "s_phy", "s_chem", "s_bio", "s_soc", "s_eng", "s_cs", "s_gk"];

const SEED_NOTES_SCHOOL = [
  { id: "sn1", title: "Algebraic identities", subject: "Mathematics", semester: "9", author: "TEXO starter", rating: 5, saved: false, own: false, tags: ["formulas"],
    body: "(a + b)² = a² + 2ab + b²\n(a − b)² = a² − 2ab + b²\na² − b² = (a + b)(a − b)\n(a + b)³ = a³ + 3a²b + 3ab² + b³\nTip: write the identity first, then substitute the values carefully." },
  { id: "sn2", title: "Photosynthesis", subject: "Biology", semester: "7", author: "TEXO starter", rating: 5, saved: false, own: false, tags: ["plants"],
    body: "Photosynthesis: plants make food using sunlight\nEquation: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ (in sunlight, with chlorophyll)\nChlorophyll: the green pigment that absorbs sunlight\nStomata: tiny pores in leaves for gas exchange\nRemember: light + water + carbon dioxide → glucose + oxygen" },
  { id: "sn3", title: "Newton's laws of motion", subject: "Physics", semester: "9", author: "TEXO starter", rating: 5, saved: false, own: false, tags: ["laws"],
    body: "First law: a body stays at rest or in uniform motion unless a net force acts (inertia).\nSecond law: F = m × a — force equals mass times acceleration.\nThird law: every action has an equal and opposite reaction.\nCommon mistake: action and reaction act on different bodies." },
  { id: "sn4", title: "Acids, bases and salts", subject: "Chemistry", semester: "10", author: "TEXO starter", rating: 4, saved: false, own: false, tags: ["chemistry"],
    body: "Acid: a substance with pH below 7 that turns blue litmus red\nBase: a substance with pH above 7 that turns red litmus blue\nNeutralisation: acid + base → salt + water\npH scale: 0–6 acidic, 7 neutral, 8–14 basic\nExample: HCl + NaOH → NaCl + H₂O" },
  { id: "sn5", title: "Parts of speech", subject: "English", semester: "6", author: "TEXO starter", rating: 4, saved: false, own: false, tags: ["grammar"],
    body: "Noun: names a person, place or thing\nPronoun: replaces a noun (he, she, it)\nVerb: shows an action or state\nAdjective: describes a noun\nAdverb: describes a verb, adjective or another adverb\nPreposition: shows position or relation (in, on, under)\nConjunction: joins words or sentences (and, but, because)" }
];
const DEMO_SCHOOL_SUBJECTS = [
  { name: "Mathematics", type: "Half-yearly", examOffset: 10, difficulty: 3, topics: ["Real numbers", "Polynomials", "Linear equations", "Quadratic equations", "Triangles", "Trigonometry"] },
  { name: "Science", type: "Unit test", examOffset: 5, difficulty: 2, topics: ["Chemical reactions", "Acids, bases and salts", "Light: reflection and refraction", "Life processes"] },
  { name: "Social Science", type: "Half-yearly", examOffset: 14, difficulty: 2, topics: ["Nationalism in India", "Resources and development", "Democracy", "Money and credit", "Industrialisation"] }
];

Object.assign(ROADMAPS, SCHOOL_ROADMAPS);
