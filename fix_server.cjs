const fs = require('fs');

let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
`  let selectedOption = course.spin_options[course.spin_options.length - 1];

  for (const option of course.spin_options) {
    cumulativeProbability += option.probability;
    if (randomValue <= cumulativeProbability) {
      selectedOption = option;
      break;
    }
  }`,
`  let selectedOptionIndex = course.spin_options.length - 1;
  let selectedOption = course.spin_options[selectedOptionIndex];

  for (let i = 0; i < course.spin_options.length; i++) {
    const option = course.spin_options[i];
    cumulativeProbability += option.probability;
    if (randomValue <= cumulativeProbability) {
      selectedOption = option;
      selectedOptionIndex = i;
      break;
    }
  }`
);

code = code.replace(
`  res.json({
    result: inserted,
    message: \`Congratulations! You won \${selectedOption.label}\`
  });`,
`  res.json({
    spin: inserted,
    selectedOptionIndex,
    message: \`Congratulations! You won \${selectedOption.label}\`
  });`
);

fs.writeFileSync('server.ts', code);
console.log('Fixed server.ts');
