import {defineField, defineType} from 'sanity'

export default defineType({
  name: 'author',
  title: 'Author',
  type: 'document',
  fields: [
    defineField({name: 'name', title: 'Name', type: 'string', validation: (r) => r.required()}),
    defineField({
      name: 'slug', title: 'Slug', type: 'slug',
      options: {source: 'name', maxLength: 96}, validation: (r) => r.required(),
    }),
    defineField({
      name: 'credentials', title: 'Credentials / role',
      description: 'Shown after the name, e.g. "LCSW" or "Counsellor"', type: 'string',
    }),
    defineField({name: 'photo', title: 'Photo', type: 'image', options: {hotspot: true}}),
    defineField({name: 'bio', title: 'Short bio', type: 'text', rows: 3}),
  ],
  preview: {select: {title: 'name', subtitle: 'credentials', media: 'photo'}},
})
