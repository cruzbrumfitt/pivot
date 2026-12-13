const {defineCliConfig} = require('sanity/cli')

module.exports = defineCliConfig({
  api: {projectId: 'bd4brzgu', dataset: 'production'},
  studioHost: 'pivotct', // -> https://pivotct.sanity.studio
})
