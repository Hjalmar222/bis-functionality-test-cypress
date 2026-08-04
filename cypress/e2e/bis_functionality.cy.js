// Avoid repetition and make the tests easier to maintain by defining commonly used selectors as constants.
const birthdateKnownCheckbox = '#bis-isBirthdateKnown input[type="checkbox"]';
const genderKnownCheckbox = '#bis-isGenderKnown input[type="checkbox"]';
const amountInput = '#bis-amount';
const generateButton = '#bis-generate-button';
const resultNumbers = '#bis-result p';
const dateInput = '#bis-date';

const openBisAccordion = () => {
  cy.get('#bis-accordion button').then(($button) => {
    if ($button.attr('aria-expanded') === 'false') {
      cy.wrap($button).realClick();
    }
  });

  cy.get('#bis-accordion button')
    .should('have.attr', 'aria-expanded', 'true');

  cy.get('#bis-content')
    .should('be.visible');
};

// Temporary workaround for the current date-field issue.
// The checkbox is toggled because the date input is not enabled correctly. As seen in the test "should enable the date field when the birthdate is known"
const setBirthdate = (date) => {
  cy.get(birthdateKnownCheckbox).check();
  cy.get(birthdateKnownCheckbox).uncheck();
  cy.get(dateInput).clear().type(date);
  cy.get(birthdateKnownCheckbox).check();
};

// helper function to check that the amount field shows an error and disables the generate button when the amount is invalid
// to avoid repeating the same code in multiple tests
const checkAmountRules = (amount) => {
  cy.get(amountInput).clear().type(amount);
  cy.contains('[role="alert"]', 'Values must be between 1 and 100.').should('be.visible');
  cy.get(generateButton).should('be.disabled');
};

describe('BIS Generator', () => {
  beforeEach(() => {
    cy.visit('/');
    openBisAccordion();
  });

  // will fail because of the bug in the date field, but it is still useful to have this test to show that the bug exists
  // not using it.skip because in a real world scenario it should fail to show us that there is a bug
  it('should enable the date field when the birthdate is known', () => {
    cy.get(dateInput).should('be.disabled');

    cy.get(birthdateKnownCheckbox).check();
    cy.get(dateInput).should('be.enabled');

    cy.get(birthdateKnownCheckbox).uncheck();
    cy.get(dateInput).should('be.disabled');
  });

  it('should generate a number that is 11 digits long', () => {
    cy.get(amountInput).clear().type('1');
    cy.get(generateButton).click();

    cy.get(resultNumbers).should('have.length', 1);
    cy.get(resultNumbers).invoke('text').should('match', /^\d{11}$/);
  });

  it('should set the month segment to 40 when birthdate is unknown and gender is known', () => {
    cy.get(birthdateKnownCheckbox).uncheck();
    cy.get(genderKnownCheckbox).check();

    cy.get(generateButton).click();

    cy.get(resultNumbers).invoke('text').then((number) => {
      const monthSegment = number.substring(2, 4);
      expect(monthSegment).to.eq('40');
    });
  });

  it('should set the month segment to 20 when both birthdate and gender are unknown', () => {
    cy.get(birthdateKnownCheckbox).uncheck();
    cy.get(genderKnownCheckbox).uncheck();

    cy.get(generateButton).click();

    cy.get(resultNumbers).invoke('text').then((number) => {
      const monthSegment = number.substring(2, 4);
      expect(monthSegment).to.eq('20');
    });
  });

  it('should add 40 to the month when birthdate and gender are both known', () => {
    setBirthdate('1990-05-15');
    cy.get(genderKnownCheckbox).check();

    cy.get(generateButton).click();

    cy.get(resultNumbers).invoke('text').then((number) => {
      const monthSegment = number.substring(2, 4);
      expect(monthSegment).to.eq('45');
    });
  });

  it('should add 20 to the month when birthdate is known and gender is unknown', () => {
    setBirthdate('1990-11-01');
    cy.get(genderKnownCheckbox).uncheck();

    cy.get(generateButton).click();

    cy.get(resultNumbers).invoke('text').then((number) => {
      const monthSegment = number.substring(2, 4);
      expect(monthSegment).to.eq('31');
    });
  });

  it('should set the year and day correctly when birthdate is known', () => {
    setBirthdate('1985-03-20');

    cy.get(generateButton).click();

    cy.get(resultNumbers).invoke('text').then((number) => {
      expect(number.substring(0, 2)).to.eq('85'); // year
      expect(number.substring(4, 6)).to.eq('20'); // day
    });
  });

  it('should ignore the entered date when birthdate is unknown', () => {
    setBirthdate('1990-05-15');
    cy.get(birthdateKnownCheckbox).uncheck();
    cy.get(genderKnownCheckbox).check();

    cy.get(generateButton).click();

    cy.get(resultNumbers).invoke('text').then((number) => {
      const monthSegment = number.substring(2, 4);
      expect(monthSegment).to.eq('40');
      expect(monthSegment).not.to.eq('45'); // would be the result if the date was used, which it shouldn't be
    });
  });

  it('should generate a different number on every click of Generate', () => {
    cy.get(generateButton).click();
    cy.get(resultNumbers).invoke('text').as('firstNumber');

    cy.get(generateButton).click();
    cy.get(resultNumbers).invoke('text').then((secondNumber) => {
      cy.get('@firstNumber').should('not.eq', secondNumber);
    });
  });

  it('should copy the number to the clipboard when the copy icon is clicked', () => {
    cy.window().then((win) => {
      cy.stub(win.navigator.clipboard, 'writeText').as('copy');
    });

    cy.get(generateButton).click();

    cy.get(resultNumbers).invoke('text').then((number) => {
      cy.get('#bis-copy').click();
      cy.get('@copy').should('have.been.calledWith', number);
    });
  });

  describe('amount of generated BIS numbers', () => {
    it('should generate exactly the given amount of numbers', () => {
      cy.get(amountInput).clear().type('3');
      cy.get(generateButton).click();

      cy.get(resultNumbers).should('have.length', 3);
    });

    it('should have each number in the batch be 11 digits long', () => {
      cy.get(amountInput).clear().type('5');
      cy.get(generateButton).click();

      cy.get(resultNumbers).each(($el) => {
        expect($el.text().trim()).to.match(/^\d{11}$/);
      });
    });

    it('should have each number in the batch be unique', () => {
      cy.get(amountInput).clear().type('5');
      cy.get(generateButton).click();

      cy.get(resultNumbers).then(($paragraphs) => {
        const numbers = [...$paragraphs].map((el) => el.innerText.trim());
        const uniqueNumbers = new Set(numbers);
        expect(uniqueNumbers.size).to.eq(numbers.length);
      });
    });

    it('should apply the month rule to every generated number', () => {
      setBirthdate('1990-05-15');
      cy.get(genderKnownCheckbox).check();
      cy.get(amountInput).clear().type('4');

      cy.get(generateButton).click();

      cy.get(resultNumbers).each(($el) => {
        const monthSegment = $el.text().trim().substring(2, 4);
        expect(monthSegment).to.eq('45');
      });
    });

    it('should show an error and disable Generate when amount is 0', () => {
      checkAmountRules('0');
    });

    it('should show an error and disable Generate when amount is negative', () => {
      checkAmountRules('-2');
    });

    it('should show an error and disable Generate when amount is above 100', () => {
      checkAmountRules('101');
    });

    it('should accept 1 and 100 as valid with no error alert', () => {
      cy.get(amountInput).clear().type('1');
      cy.contains('[role="alert"]', 'Values must be between 1 and 100.').should('not.exist');
      cy.get(generateButton).should('not.be.disabled');

      cy.get(amountInput).clear().type('100');
      cy.contains('[role="alert"]', 'Values must be between 1 and 100.').should('not.exist');
      cy.get(generateButton).should('not.be.disabled');
    });

    it('should generate 1 BIS number when amount is cleared (empty)', () => {
      cy.get(amountInput).clear();

      cy.contains('[role="alert"]', 'Values must be between 1 and 100.').should('not.exist');
      cy.get(generateButton).click();
      cy.get(resultNumbers).should('have.length', 1);
    });
  });
});