import { mount, shallowMount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { homepageProjectLinks } from '@/data/homepage'
import {
  PERSONAL_EMAIL,
  PERSONAL_PHONE,
  PERSONAL_FACEBOOK_URL,
  PERSONAL_GITHUB_URL,
} from '@/data/constants'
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
      PERSONAL_GITHUB_URL,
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
  it('opens An and Hachi Note from the first two project slots', () => {
    const links = shallowMount(ProjectRoom).findAll('.shelf a').slice(0, 2)
    expect(links.map((link) => [link.get('span').text(), link.attributes('href')])).toEqual([
      ['01', 'https://an-mam-xanh.t-h-ch-1372.chatgpt.site/'],
      ['02', 'https://hachitubg.github.io/hachi-note/'],
    ])
  })
  it('displays a description for every project', () => {
    const room = shallowMount(ProjectRoom)
    expect(room.findAll('a small').map((item) => item.text())).toEqual(
      homepageProjectLinks.map((item) => item.description),
    )
  })
  it('shows every skill and description without interaction', () => {
    const bag = mount(SkillBag)
    expect(bag.find('button, select').exists()).toBe(false)
    const entries = Object.values(inventory).flatMap((group) => Object.entries(group))
    expect(
      bag.findAll('dl > div').map((row) => [row.get('dt').text(), row.get('dd').text()]),
    ).toEqual(entries)
  })
})
