// <promptdot>
// {
//   "schemaVersion": 1,
//   "blocks": [
//     {
//       "id": "a1b2c3d4",
//       "name": "",
//       "text": "You are a helpful assistant."
//     },
//     {
//       "id": "87342099-297c-4057-8caf-ef303b35290b",
//       "name": "goal",
//       "text": "Something useful!"
//     }
//   ]
// }
// </promptdot>

// <promptdot:generated>
export function goal(): string {
  return `Something useful!`;
}

export function prompt(): string {
  return [
    `You are a helpful assistant.`,
    goal()
  ].join("\n\n");
}
// </promptdot:generated>
