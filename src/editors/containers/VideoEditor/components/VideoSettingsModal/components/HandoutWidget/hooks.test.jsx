import * as hooks from './hooks';

const testValue = '@testVALUEVALIDhANdoUT';

describe('VideoEditorHandout hooks', () => {
  describe('parseHandoutName', () => {
    test('it returns none when given null', () => {
      expect(hooks.parseHandoutName({ handout: null })).toEqual('None');
    });
    test('it returns the part after the last @', () => {
      expect(hooks.parseHandoutName({ handout: testValue })).toEqual('testVALUEVALIDhANdoUT');
    });
    test('it returns the file name for a /static/ handout', () => {
      expect(hooks.parseHandoutName({ handout: '/static/W5S1_Handout.pdf' })).toEqual('W5S1_Handout.pdf');
      expect(hooks.parseHandoutName({ handout: '/static/W5S1_Handout.pdf?v=2' })).toEqual('W5S1_Handout.pdf');
    });
  });

  describe('checkValidFileSize', () => {
    const onSizeFail = jest.fn();
    it('returns false for files over 20 MB', () => {
      expect(hooks.checkValidFileSize({ file: { name: testValue, size: 20000001 }, onSizeFail })).toEqual(false);
      expect(onSizeFail).toHaveBeenCalled();
    });
    it('returns true for a valid file size', () => {
      expect(hooks.checkValidFileSize({ file: { name: testValue, size: 20000 }, onSizeFail })).toEqual(true);
    });
  });
});
