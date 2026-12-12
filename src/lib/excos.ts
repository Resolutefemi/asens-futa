export type ExcoMember = {
  name: string;
  role: string;
  quote: string;
  image: string;
};

export const EXCO_MEMBERS: ExcoMember[] = [
  {
    name: "Lawal Victor Oluwagbemiga",
    role: "President",
    quote: "The captain of the ship, the head of the table.",
    image: "/excos/lawal-victor.jpg",
  },
  {
    name: "Otunaiya Ejooluwa Godsown",
    role: "Vice President",
    quote: "A leader in their own right.",
    image: "/excos/otunaiya-ejooluwa.jpg",
  },
  {
    name: "Maduabuchi Emmanuel Akaka",
    role: "General Secretary",
    quote: "Keeping our administration organized.",
    image: "/excos/maduabuchi-emmanuel.jpg",
  },
  {
    name: "Adams Emmanuel Ojonuba",
    role: "Assistant General Secretary",
    quote: "A good system needs good backup.",
    image: "/excos/adams-emmanuel.jpg",
  },
  {
    name: "Oluwabukunmi Akinbisola",
    role: "Financial Secretary",
    quote: "Keeping our financial records in order.",
    image: "/excos/oluwabukunmi-akinbisola.jpg",
  },
  {
    name: "Adedoyin Hilary",
    role: "Treasurer",
    quote: "Safekeeping and proper management of departmental funds.",
    image: "/excos/adedoyin-hilary.jpg",
  },
  {
    name: "Akinola Ajibola Arike",
    role: "Director of Welfare",
    quote: "Students are more than names on a class list.",
    image: "/excos/akinola-ajibola.jpg",
  },
  {
    name: "Alonge Temitope Precious",
    role: "Director of Socials",
    quote: "There is space for you here.",
    image: "/excos/alonge-temitope.jpg",
  },
  {
    name: "Ariyo Oluwafemi Stephen",
    role: "Director of Software",
    quote: "Building projects and exploring opportunities in software.",
    image: "/excos/ariyo-oluwafemi.jpg",
  },
  {
    name: "Ajayi Prevail Ponle",
    role: "Director of Sports",
    quote: "Talent, teamwork and healthy competition.",
    image: "/excos/ajayi-prevail.jpg",
  },
];

export type DisciplineTrack = {
  code: string;
  name: string;
  description: string;
  snippetTitle: string;
  snippet: string[];
};

export const DISCIPLINE_TRACKS: DisciplineTrack[] = [
  {
    code: "WEB",
    name: "Web Engineering",
    description:
      "Designing and building for the browser and beyond: frontend interfaces, backend APIs and everything in between, shipped to real users.",
    snippetTitle: "traverse.py",
    snippet: [
      "from collections import deque",
      "def shortest_path(graph, start, goal):",
      "    seen, queue = {start}, deque([[start]])",
      "    while queue:",
      "        path = queue.popleft()",
      "        if path[-1] == goal: return path",
    ],
  },
  {
    code: "CLD",
    name: "Cloud & DevOps",
    description:
      "Automating builds, containerizing services, and keeping deployments reliable with CI/CD pipelines, observability, and cloud infrastructure.",
    snippetTitle: "release · main",
    snippet: [
      "✓ Install dependencies       12s",
      "✓ Type check & lint          31s",
      "✓ Unit + integration tests   1m 04s",
      "● Build container image      running",
      "○ Deploy to production       queued",
    ],
  },
  {
    code: "SEC",
    name: "Cyber Security",
    description:
      "Auditing applications, hardening campus systems, and practicing defensive and offensive security through hands on labs and CTFs.",
    snippetTitle: "zsh · recon",
    snippet: [
      "$ nmap -sV --top-ports 20 10.0.4.17",
      "22/tcp   open  ssh    OpenSSH 9.6",
      "443/tcp  open  https  nginx 1.27",
      "$ ./harden.sh --profile campus",
      "✓ firewall rules applied  ✓ proxy behind SSO",
    ],
  },
  {
    code: "NET",
    name: "Networks & Systems",
    description:
      "Understanding how packets, protocols, operating systems, and distributed nodes communicate under real world latency and load.",
    snippetTitle: "cluster 01",
    snippet: [
      "Uptime: 99.98%   p95 latency: 42ms",
      "Nodes:  12 / 12  healthy",
      "✓ lecture hall ap 04 back online",
      "✓ nightly backup verified (1.4 TB)",
    ],
  },
  {
    code: "DAT",
    name: "Data Engineering",
    description:
      "Modeling schemas, cleaning pipelines, and turning raw departmental and product datasets into fast, trustworthy analytics.",
    snippetTitle: "registry.model",
    snippet: [
      "student   (matric_no, programme_id, level)",
      "programme (programme_id, faculty)",
      "enrolment (matric_no, course_code, session)",
      "3 entities · 2 relations · 3rd normal form",
    ],
  },
  {
    code: "AI",
    name: "AI & Machine Learning",
    description:
      "Training models, evaluating embeddings, and integrating intelligent workflows responsibly into practical student built software.",
    snippetTitle: "intake.ipynb",
    snippet: [
      "In [4]: model.fit(X_train, y_train)",
      "        plot(history.accuracy)",
      "val_accuracy: 0.94  ·  epoch 9 / 9",
    ],
  },
  {
    code: "GAM",
    name: "Game Development",
    description:
      "Building interactive 2D and 3D games, physics systems, gameplay mechanics, and shaders with engines like Unity, Godot, and Unreal.",
    snippetTitle: "player.gd",
    snippet: [
      "extends CharacterBody2D",
      "const SPEED = 260.0",
      "func _physics_process(delta):",
      "    var dir = Input.get_axis(\"left\", \"right\")",
      "    velocity.x = dir * SPEED",
      "    move_and_slide()",
    ],
  },
];
