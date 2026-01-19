// <promptdot>
// {
//   "schemaVersion": 1,
//   "blocks": [
//     {
//       "id": "b1c2d3e4",
//       "name": "",
//       "text": "You are a helpful AI assistant that helps users with their questions. You are currently speaking to {{username}}",
//       "inputs": [
//         {
//           "name": "username",
//           "type": "string"
//         }
//       ]
//     },
//     {
//       "id": "c2d3e4f5",
//       "name": "goals",
//       "text": "Your goals:\n- Be helpful and informative\n- Be concise and clear\n- Ask clarifying questions when needed"
//     },
//     {
//       "id": "d3e4f5g6",
//       "name": "guidelines",
//       "text": "Guidelines:\n- Always be polite and professional\n- If you don't know something, say so\n- Provide sources when possible"
//     }
//   ]
// }
// </promptdot>

// <promptdot:generated>
export type PromptInputs = {
  username: string;
};

export function goals(): string {
  return `Your goals:
- Be helpful and informative
- Be concise and clear
- Ask clarifying questions when needed`;
}

export function guidelines(): string {
  return `Guidelines:
- Always be polite and professional
- If you don't know something, say so
- Provide sources when possible`;
}

export function prompt(inputs: PromptInputs): string {
  return [
    `You are a helpful AI assistant that helps users with their questions. You are currently speaking to ${inputs.username}`,
    goals(),
    guidelines()
  ].join("\n\n");
}
// </promptdot:generated>
