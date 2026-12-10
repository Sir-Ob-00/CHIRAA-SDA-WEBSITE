export const aboutResources = [
  ['General Conference', 'https://gc.adventist.org/'],
  ['Other departmental resources', 'https://www.revivalandreformation.org/resources/gc'],
  ['Relevant Books', 'https://www.adventsource.org/'],
  ['Strategic Plan', 'https://iwillgo.org/'],
  ['Ten Days of Prayer', 'https://www.tendaysofprayer.org/'],
  ['Sabbath School/Personal Ministry', 'https://ssnet.org/'],
  ['Sabbath School downloads', 'https://www.sabbath.school/'],
  ['Sabbath School Slide show', 'https://www.fustero.es/index_en.php'],
  ['Youth Resources', 'https://www.gcyouthministries.org/resources/'],
  ['Women Ministry', 'https://women.adventist.org/'],
  ['Children Ministry', 'https://children.adventist.org/'],
  ['Stewardship', 'https://stewardship.adventist.org/'],
].map(([title, url]) => ({ title, links: [{ label: title, url }] }));
