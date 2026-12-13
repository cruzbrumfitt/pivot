import {defineArrayMember, defineField, defineType} from 'sanity'

export default defineType({
  name: 'post',
  title: 'Article',
  type: 'document',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string', validation: (r) => r.required().max(110)}),
    defineField({
      name: 'slug', title: 'URL slug', type: 'slug',
      description: 'Click "Generate". Becomes pivotct.com.au/blog/<slug>/',
      options: {source: 'title', maxLength: 96}, validation: (r) => r.required(),
    }),
    defineField({name: 'author', title: 'Author', type: 'reference', to: [{type: 'author'}], validation: (r) => r.required()}),
    defineField({name: 'category', title: 'Category', type: 'reference', to: [{type: 'category'}], validation: (r) => r.required()}),
    defineField({
      name: 'publishedAt', title: 'Publish date', type: 'datetime',
      initialValue: () => new Date().toISOString(), validation: (r) => r.required(),
    }),
    defineField({
      name: 'coverImage', title: 'Cover image', type: 'image', options: {hotspot: true},
      description: 'Landscape works best (about 3:2).',
      fields: [defineField({name: 'alt', title: 'Alt text (describe the image)', type: 'string'})],
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'excerpt', title: 'Summary', type: 'text', rows: 3,
      description: 'One or two sentences. Used for search engines and social sharing.',
      validation: (r) => r.required().max(240),
    }),
    defineField({
      name: 'body', title: 'Article', type: 'array',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            {title: 'Paragraph', value: 'normal'},
            {title: 'Heading', value: 'h2'},
            {title: 'Subheading', value: 'h3'},
            {title: 'Quote', value: 'blockquote'},
          ],
          lists: [{title: 'Bullets', value: 'bullet'}, {title: 'Numbered', value: 'number'}],
          marks: {
            decorators: [{title: 'Bold', value: 'strong'}, {title: 'Italic', value: 'em'}],
            annotations: [{
              name: 'link', type: 'object', title: 'Link',
              fields: [{name: 'href', type: 'url', title: 'URL',
                validation: (r) => r.uri({scheme: ['http', 'https', 'mailto', 'tel']})}],
            }],
          },
        }),
        defineArrayMember({
          type: 'image', options: {hotspot: true},
          fields: [
            defineField({name: 'alt', type: 'string', title: 'Alt text'}),
            defineField({name: 'caption', type: 'string', title: 'Caption'}),
          ],
        }),
      ],
      validation: (r) => r.required(),
    }),
  ],
  orderings: [{title: 'Newest first', name: 'dateDesc', by: [{field: 'publishedAt', direction: 'desc'}]}],
  preview: {
    select: {title: 'title', author: 'author.name', media: 'coverImage', date: 'publishedAt'},
    prepare: ({title, author, media, date}) => ({
      title, media,
      subtitle: [author, date && new Date(date).toLocaleDateString('en-AU')].filter(Boolean).join(' · '),
    }),
  },
})
