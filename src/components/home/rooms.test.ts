import { mount, shallowMount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { homepageProjectLinks } from '@/data/homepage'
import { PERSONAL_EMAIL, PERSONAL_PHONE, PERSONAL_FACEBOOK_URL } from '@/data/constants'
import ProfileCard from './ProfileCard.vue'
import ProjectRoom from './ProjectRoom.vue'
import SkillBag from './SkillBag.vue'
import { inventory } from './world'

describe('yard destinations', () => {
  it('shows only public contact channels on the character card', () => {
    const card = shallowMount(ProfileCard)
    expect(card.findAll('a').map((link) => link.attributes('href'))).toEqual([
      'mailto:' + PERSONAL_EMAIL,
      'tel:' + PERSONAL_PHONE,
      PERSONAL_FACEBOOK_URL,
    ])
    expect(card.find('nav,select').exists()).toBe(false)
  })
  it('keeps the house focused on portfolio links', () => {
    const room = shallowMount(ProjectRoom)
    expect(room.findAll('a').map((link) => link.attributes('href'))).toEqual(
      homepageProjectLinks.map((project) => project.url),
    )
    expect(room.find('nav,select,address').exists()).toBe(false)
  })
  it('clears the selected skill when changing the inventory group', async () => {
    const bag = mount(SkillBag)
    expect(bag.find('nav,a,address').exists()).toBe(false)
    for (const [group, skills] of Object.entries(inventory)) {
      await bag.get('select').setValue(group)
      expect(bag.get('p').text()).toContain('Chọn một')
      expect(bag.findAll('button').map((b) => b.text())).toEqual(Object.keys(skills))
      await bag.get('button').trigger('click')
      expect(bag.get('p').text()).toBe(Object.values(skills)[0])
    }
  })
})
