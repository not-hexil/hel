export type Pose = "peek" | "carry" | "run" | "caught" | "asleep";

const head = (eyes: "sly" | "wide" | "shut") => `
  <path class="r-fur" d="M34 30C30 14 34 7 41 8C49 9 55 17 58 24C67 20 83 20 92 24C95 17 101 9 109 8C116 7 120 14 116 30C124 39 129 49 131 59C121 72 99 85 75 86C51 85 29 72 19 59C21 49 26 39 34 30Z"/>
  <path class="r-thin" d="M41 25C39 18 40 15 43 16C47 17 50 21 52 26M109 25C111 18 110 15 107 16C103 17 100 21 98 26"/>
  <path class="r-ink" d="M71 47C62 38 44 39 32 50C27 55 26 59 29 62C41 68 60 68 69 59C72 56 73 51 71 47ZM79 47C88 38 106 39 118 50C123 55 124 59 121 62C109 68 90 68 81 59C78 56 77 51 79 47Z"/>
  <path class="r-thin" d="M72 24C73 31 73 37 71 42M78 24C77 31 77 37 79 42M46 33C52 30 60 31 65 35M104 33C98 30 90 31 85 35"/>
  ${
    eyes === "shut"
      ? `<path class="r-eye-line" d="M42 55C47 59 55 59 60 54M90 54C95 59 103 59 108 55"/>`
      : eyes === "wide"
        ? `<circle class="r-eye" cx="52" cy="53" r="9"/><circle class="r-eye" cx="98" cy="53" r="9"/><circle class="r-ink" cx="53" cy="54" r="3.4"/><circle class="r-ink" cx="97" cy="54" r="3.4"/>`
        : `<path class="r-eye" d="M43 51C49 47 58 48 62 53C58 60 47 60 43 51ZM107 51C101 47 92 48 88 53C92 60 103 60 107 51Z"/><circle class="r-ink" cx="56" cy="53" r="3"/><circle class="r-ink" cx="100" cy="53" r="3"/>`
  }
  <path class="r-ink" d="M67 66C70 62 80 62 83 66C83 70 78 73 75 73C72 73 67 70 67 66Z"/>
  <path class="r-thin" d="${eyes === "wide" ? "M71 79C73 76 77 76 79 79C79 83 71 83 71 79Z" : "M75 73V77C71 81 66 80 64 77M75 77C79 81 84 80 87 76"}"/>
  <path class="r-thin" d="M30 69C22 69 14 71 8 74M33 73C26 76 20 80 16 85M120 69C128 69 136 71 142 74M117 73C124 76 130 80 134 85"/>`;

const tail = (at: string) => `<g transform="${at}">
  <path class="r-fur" d="M2 0C16 -8 30 -24 34 -44C37 -58 52 -62 58 -50C66 -30 46 8 10 20Z"/>
  <path class="r-ink" d="M33 -40C40 -36 52 -34 60 -38C59 -32 58 -27 56 -23C47 -22 37 -26 30 -31ZM24 -20C32 -14 42 -10 50 -11C46 -5 41 0 37 4C28 2 19 -4 14 -9ZM38 -55C43 -62 54 -61 58 -50C50 -47 43 -49 38 -55Z"/></g>`;

const poses: Record<Pose, { box: string; body: string }> = {
  peek: {
    box: "0 0 150 112",
    body: `<path class="r-fur" d="M30 112C30 92 46 80 75 80C104 80 120 92 120 112Z"/>${head("sly")}
      <path class="r-fur" d="M16 112C14 99 19 92 27 92C35 92 40 99 38 112ZM112 112C110 99 115 92 123 92C131 92 136 99 134 112Z"/>
      <path class="r-thin" d="M23 103V112M31 103V112M119 103V112M127 103V112"/>`,
  },
  carry: {
    box: "-4 -42 214 222",
    body: `${tail("translate(112 150)")}
      <path class="r-fur" d="M42 82C32 106 30 134 40 158C52 168 98 168 110 158C120 134 118 106 108 82Z"/>
      <path class="r-thin" d="M56 108C50 126 54 146 64 156M94 108C100 126 96 146 86 156"/>
      <path class="r-fur" d="M42 154C34 158 32 168 38 172H68C70 164 64 156 56 156ZM108 154C116 158 118 168 112 172H82C80 164 86 156 94 156Z"/>
      <path class="r-fur" d="M34 96C16 82 8 50 14 22C17 14 28 15 28 24C25 48 32 68 46 80ZM116 96C134 82 142 50 136 22C133 14 122 15 122 24C125 48 118 68 104 80Z"/>${head("sly")}`,
  },
  run: {
    box: "-70 -4 224 140",
    body: `<g transform="matrix(-1 0 0 1 8 92)">${tail("rotate(-34)")}</g>
      <path class="r-fur" d="M-2 76C14 58 48 58 78 72C96 84 92 106 70 110C40 116 12 114 0 104C-8 94 -8 84 -2 76Z"/>
      <path class="r-fur" d="M4 100C-8 108 -20 110 -30 122C-28 130 -16 130 -10 126C2 122 14 118 22 110ZM70 106C82 114 94 114 104 124C102 132 90 132 84 128C74 124 62 118 54 110Z"/>
      <path class="r-fur" d="M26 108C24 118 28 126 38 130C46 130 46 124 42 120C40 116 42 112 44 108Z"/>
      <g transform="translate(30 4) scale(.82) rotate(6 75 50)">${head("wide")}</g>`,
  },
  caught: {
    box: "-18 -8 214 188",
    body: `${tail("translate(112 150)")}
      <path class="r-fur" d="M42 82C32 106 30 134 40 158C52 168 98 168 110 158C120 134 118 106 108 82Z"/>
      <path class="r-thin" d="M56 108C50 126 54 146 64 156M94 108C100 126 96 146 86 156"/>
      <path class="r-fur" d="M42 154C34 158 32 168 38 172H68C70 164 64 156 56 156ZM108 154C116 158 118 168 112 172H82C80 164 86 156 94 156Z"/>
      <path class="r-fur" d="M40 92C20 102 2 96 -8 78C-12 70 -4 64 2 70C10 82 24 84 38 78ZM110 92C130 102 148 96 158 78C162 70 154 64 148 70C140 82 126 84 112 78Z"/>${head("wide")}`,
  },
  asleep: {
    box: "-6 -8 212 132",
    body: `<path class="r-fur" d="M60 116C40 92 70 44 124 42C176 42 204 78 194 104C190 116 176 118 160 118H70Z"/>
      <g transform="translate(-6 34) scale(.92) rotate(-5 75 50)">${head("shut")}</g>
      <g transform="translate(204 92) rotate(200) scale(1.05 -1)">${tail("rotate(52)")}</g>`,
  },
};

export const raccoonBox = (pose: Pose) => poses[pose].box;
export const raccoonMarkup = (pose: Pose) => poses[pose].body;
