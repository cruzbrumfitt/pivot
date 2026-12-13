import {defineField, defineType} from 'sanity'

export default defineType({
  name: 'category',
  title: 'Category',
  type: 'document',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string', validation: (r) => r.required()}),
    defineField({
      name: 'slug', title: 'Slug', type: 'slug',
      options: {source: 'title', maxLength: 64}, validation: (r) => r.required(),
    }),
    defineField({
      name: 'color', title: 'Dot colour', type: 'string', initialValue: 'orange',
      options: {list: ['orange', 'green', 'pink', 'blue', 'purple', 'teal']},
    }),
  ],
  preview: {select: {title: 'title'}},
})
